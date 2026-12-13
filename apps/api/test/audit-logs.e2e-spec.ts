import { randomUUID } from 'node:crypto';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { AuditLogPage } from '@motorent/contracts/audit';
import type { Contract } from '@motorent/contracts/contracts';
import { shopDateOf } from '@motorent/contracts/shop-time';
import { PrismaService } from '../src/database/prisma.service';
import { createTestApp, csrf, loginAgent } from './support/http';
import { seedFleet, type SeededFleet } from './support/seed-fleet';
import { seedUser } from './support/seed-user';

type Agent = Awaited<ReturnType<typeof loginAgent>>;

const DAY_MS = 86_400_000;
const iso = (date: Date) => date.toISOString();

describe('Audit log (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let owner: Agent;
  let staff: Agent;
  let staffId: string;
  let fleet: SeededFleet;
  let rider: string;
  let contract: Contract;

  const page = async (query: string) =>
    (await owner.get(`/api/v1/audit-logs?${query}`).expect(200)).body as AuditLogPage;

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    await seedUser(prisma, { username: 'chu', password: 'owner-password-1', role: 'OWNER' });
    await seedUser(prisma, { username: 'xuan', password: 'staff-password-1', role: 'STAFF' });
    owner = await loginAgent(app, 'chu', 'owner-password-1');
    staff = await loginAgent(app, 'xuan', 'staff-password-1');
    staffId = (await prisma.user.findUniqueOrThrow({ where: { username: 'xuan' } })).id;
    fleet = await seedFleet(prisma, ['43N1-100.01']);
    await prisma.customer.update({
      where: { id: fleet.customerId },
      data: { documentType: 'PASSPORT', documentNumber: 'N7654321', documentKey: 'N7654321' },
    });
    rider = (
      await prisma.driver.create({
        data: {
          customerId: fleet.customerId,
          fullName: 'Ian Moss',
          licenseClass: 'A',
          licenseNumber: '790123400006',
          licenseIssuedOn: new Date('2019-04-02T00:00:00.000Z'),
        },
      })
    ).id;
    const start = Math.floor(Date.now() / 60_000) * 60_000 + 5 * DAY_MS;
    contract = (
      await staff
        .post('/api/v1/contracts')
        .set(csrf)
        .send({
          requestId: randomUUID(),
          holdId: null,
          paperNumber: 'N-0001',
          customerId: fleet.customerId,
          driverIds: [rider],
          vehicleId: fleet.vehicleIds[0] ?? '',
          pickupAt: iso(new Date(start)),
          returnAt: iso(new Date(start + 3 * DAY_MS)),
          delivery: null,
          paperRentVnd: 450_000,
          paperDeliveryFeeVnd: 0,
          adjustmentReason: '',
          deposit: { amountVnd: 2_000_000, method: 'CASH' },
          payment: { rentVnd: 450_000, method: 'CASH', foreignCash: null },
          itemsGiven: { helmets: 1, raincoats: 0, registrationCopy: true },
          pickupOdometerKm: 1_200,
          fuelPercent: 100,
          unlicensedAcknowledged: false,
          note: 'A',
          acknowledgeConflicts: true,
        })
        .expect(201)
    ).body as Contract;
  });

  afterAll(async () => {
    await app.close();
  });

  it('lists the log newest first, with who, what and a readable label', async () => {
    await staff
      .patch(`/api/v1/contracts/${contract.id}`)
      .set(csrf)
      .send({
        updatedAt: contract.updatedAt,
        paperRentVnd: contract.paperRentVnd,
        paperDeliveryFeeVnd: contract.paperDeliveryFeeVnd,
        adjustmentReason: contract.adjustmentReason,
        deposit: { amountVnd: contract.deposit.amountVnd, method: contract.deposit.method },
        paperNumber: contract.paperNumber,
        driverIds: contract.drivers.map((driver) => driver.id),
        itemsGiven: contract.itemsGiven,
        pickupOdometerKm: contract.pickupOdometerKm,
        fuelPercent: contract.fuelPercent,
        note: 'B',
        unlicensedAcknowledged: false,
      })
      .expect(200);
    const { data } = await page(`entityType=Contract&entityId=${contract.id}`);
    expect(data.map((entry) => entry.action)).toEqual(['CONTRACT_UPDATED', 'CONTRACT_CREATED']);
    const [updated] = data;
    expect(updated).toMatchObject({
      label: 'N-0001',
      actor: { id: staffId },
      before: { note: 'A' },
      after: { note: 'B' },
    });
  });

  it('filters by person, record, action and dates, and pages by cursor', async () => {
    for (let index = 0; index < 51; index += 1) {
      await staff
        .post(`/api/v1/contracts/${contract.id}/payments`)
        .set(csrf)
        .send({
          requestId: randomUUID(),
          category: 'DAMAGE',
          amountVnd: 1_000,
          method: 'CASH',
          foreignCash: null,
          note: '',
        })
        .expect(201);
    }
    const query = `actorId=${staffId}&action=PAYMENT_RECORDED`;
    const first = await page(query);
    expect(first.data).toHaveLength(50);
    expect(first.data.every((entry) => entry.action === 'PAYMENT_RECORDED')).toBe(true);
    expect(first.data[0]?.label).toBe('N-0001');
    expect(first.nextCursor).not.toBeNull();
    const second = await page(`${query}&before=${first.nextCursor ?? ''}`);
    expect(second.data).toHaveLength(1);
    expect(second.nextCursor).toBeNull();
    const ids = new Set([...first.data, ...second.data].map((entry) => entry.id));
    expect(ids.size).toBe(51);

    const today = shopDateOf(new Date());
    const yearAgo = new Date(Date.now() - 365 * DAY_MS).toISOString().slice(0, 10);
    expect((await page(`${query}&from=${yearAgo}&to=${yearAgo}`)).data).toEqual([]);
    expect((await page(`${query}&from=${yearAgo}&to=${today}`)).data).toHaveLength(50);
    await owner.get('/api/v1/audit-logs?before=abc').expect(400);
  });

  it('keeps the log from staff', async () => {
    await staff.get('/api/v1/audit-logs').expect(403);
  });

  it('names riders, models, locations, addenda and closings', async () => {
    await prisma.auditLog.createMany({
      data: [
        { actorId: staffId, action: 'DRIVER_UPDATED', entityType: 'Driver', entityId: rider },
        {
          actorId: staffId,
          action: 'BIKE_MODEL_UPDATED',
          entityType: 'BikeModel',
          entityId: fleet.bikeModelId,
        },
        {
          actorId: staffId,
          action: 'LOCATION_UPDATED',
          entityType: 'Location',
          entityId: fleet.locationId,
        },
      ],
    });
    await staff
      .post(`/api/v1/contracts/${contract.id}/extensions`)
      .set(csrf)
      .send({
        requestId: randomUUID(),
        newReturnAt: iso(new Date(new Date(contract.returnAt).getTime() + 2 * DAY_MS)),
        paperExtraVnd: 300_000,
        adjustmentReason: '',
        payment: { rentVnd: 300_000, method: 'CASH', foreignCash: null },
        note: '',
        acknowledgeConflicts: true,
      })
      .expect(201);
    const drawer = (await staff.get('/api/v1/cash-closings/current').expect(200)).body as {
      figures: { expectedVnd: number };
    };
    await staff
      .post('/api/v1/cash-closings')
      .set(csrf)
      .send({
        requestId: randomUUID(),
        expectedVnd: drawer.figures.expectedVnd,
        countedVnd: drawer.figures.expectedVnd,
        note: '',
      })
      .expect(201);

    const labelOf = async (entityType: string) =>
      (await page(`entityType=${entityType}`)).data[0]?.label;
    expect(await labelOf('Driver')).toBe('Ian Moss');
    expect(await labelOf('BikeModel')).toBe('Honda Lead');
    expect(await labelOf('Location')).toBe('Cơ sở 1');
    expect(await labelOf('ContractExtension')).toBe('N-0001');
    expect(await labelOf('CashClosing')).toBe('xuan');
  });
});
