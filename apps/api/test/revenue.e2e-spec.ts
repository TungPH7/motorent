import { randomUUID } from 'node:crypto';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { Contract } from '@motorent/contracts/contracts';
import type {
  AdjustmentList,
  RevenuePaymentList,
  RevenueResponse,
} from '@motorent/contracts/revenue';
import { shopDateOf } from '@motorent/contracts/shop-time';
import { PrismaService } from '../src/database/prisma.service';
import { createTestApp, csrf, loginAgent } from './support/http';
import { seedFleet, type SeededFleet } from './support/seed-fleet';
import { seedUser } from './support/seed-user';

type Agent = Awaited<ReturnType<typeof loginAgent>>;

const DAY_MS = 86_400_000;
const iso = (date: Date) => date.toISOString();

describe('Revenue (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let owner: Agent;
  let lan: Agent;
  let lanId: string;
  let fleet: SeededFleet;
  let rider: string;
  let paperSeq = 0;
  let daySeq = 0;

  /** A three-day rental Lan enters, on days of its own; rent paid in cash at handover. */
  async function rental(vehicle: number, paperRentVnd = 450_000, adjustmentReason = '') {
    const start = Math.floor(Date.now() / 60_000) * 60_000 + (daySeq += 4) * DAY_MS;
    return (
      await lan
        .post('/api/v1/contracts')
        .set(csrf)
        .send({
          requestId: randomUUID(),
          holdId: null,
          paperNumber: `R-${(paperSeq += 1).toString().padStart(4, '0')}`,
          customerId: fleet.customerId,
          driverIds: [rider],
          vehicleId: fleet.vehicleIds[vehicle] ?? '',
          pickupAt: iso(new Date(start)),
          returnAt: iso(new Date(start + 3 * DAY_MS)),
          delivery: null,
          paperRentVnd,
          paperDeliveryFeeVnd: 0,
          adjustmentReason,
          deposit: { amountVnd: 2_000_000, method: 'CASH' },
          payment: { rentVnd: paperRentVnd, method: 'CASH', foreignCash: null },
          itemsGiven: { helmets: 1, raincoats: 0, registrationCopy: true },
          pickupOdometerKm: 1_200,
          fuelPercent: 100,
          unlicensedAcknowledged: false,
          note: '',
          acknowledgeConflicts: true,
        })
        .expect(201)
    ).body as Contract;
  }
  /** Moves the contract's only payment so far to `at`. */
  const movePayments = (contractId: string, at: string) =>
    prisma.payment.updateMany({ where: { contractId }, data: { receivedAt: new Date(at) } });
  const addPayment = (contractId: string, amountVnd: number, at: string, extra: object = {}) =>
    prisma.payment.create({
      data: {
        contractId,
        category: 'DAMAGE',
        amountVnd,
        method: 'CASH',
        receivedById: lanId,
        receivedAt: new Date(at),
        ...extra,
      },
    });
  const revenue = async (query: string) =>
    (await owner.get(`/api/v1/revenue?${query}`).expect(200)).body as RevenueResponse;
  const bucket = (view: RevenueResponse, period: string) =>
    view.buckets.find((candidate) => candidate.period === period);

  let november: Contract;

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    await seedUser(prisma, { username: 'chu', password: 'owner-password-1', role: 'OWNER' });
    await seedUser(prisma, { username: 'lanh', password: 'staff-password-1', role: 'STAFF' });
    owner = await loginAgent(app, 'chu', 'owner-password-1');
    lan = await loginAgent(app, 'lanh', 'staff-password-1');
    lanId = (await prisma.user.findUniqueOrThrow({ where: { username: 'lanh' } })).id;
    fleet = await seedFleet(prisma, ['43R1-100.01', '43R1-100.02', '43R1-100.03']);
    await prisma.customer.update({
      where: { id: fleet.customerId },
      data: { documentType: 'PASSPORT', documentNumber: 'R7654321', documentKey: 'R7654321' },
    });
    rider = (
      await prisma.driver.create({
        data: {
          customerId: fleet.customerId,
          fullName: 'Ada Lane',
          licenseClass: 'A',
          licenseNumber: '790123400004',
          licenseIssuedOn: new Date('2019-04-02T00:00:00.000Z'),
        },
      })
    ).id;
    // November 2026, a month no other test uses: rent at 23:59 on the 1st (shop time), a deposit
    // deduction at 00:00 on the 2nd, and money given back that morning.
    november = await rental(0);
    await movePayments(november.id, '2026-11-01T16:59:00.000Z');
    await addPayment(november.id, 100_000, '2026-11-01T17:00:00.000Z', { method: 'DEPOSIT' });
    await lan
      .post(`/api/v1/contracts/${november.id}/payments`)
      .set(csrf)
      .send({
        requestId: randomUUID(),
        category: 'RENT',
        amountVnd: -100_000,
        method: 'CASH',
        foreignCash: null,
        note: 'Trả sớm',
      })
      .expect(201);
    await prisma.payment.updateMany({
      where: { contractId: november.id, amountVnd: -100_000 },
      data: { receivedAt: new Date('2026-11-02T01:00:00.000Z') },
    });
  });

  afterAll(async () => {
    await app.close();
  });

  it('sums November by day in shop time, give-backs and deposit deductions included', async () => {
    const view = await revenue('granularity=DAY&period=2026-11');
    expect(view.buckets).toHaveLength(30);
    expect(bucket(view, '2026-11-01')?.totalVnd).toBe(450_000);
    expect(bucket(view, '2026-11-02')).toMatchObject({
      totalVnd: 0,
      byMethod: { CASH: -100_000, TRANSFER: 0, DEPOSIT: 100_000 },
    });
    expect(view.totalVnd).toBe(450_000);
  });

  it('splits the month by bike after a swap, and by who took the money', async () => {
    const october = await rental(1);
    await prisma.contract.update({
      where: { id: october.id },
      data: {
        pickupAt: new Date('2026-10-01T02:00:00.000Z'),
        returnAt: new Date('2026-10-20T02:00:00.000Z'),
        vehicleId: fleet.vehicleIds[2] ?? '',
      },
    });
    await prisma.vehicleSwap.create({
      data: {
        requestId: randomUUID(),
        contractId: october.id,
        fromVehicleId: fleet.vehicleIds[1] ?? '',
        toVehicleId: fleet.vehicleIds[2] ?? '',
        swappedAt: new Date('2026-10-10T02:00:00.000Z'),
        fromOdometerKm: 1_300,
        fromFuelPercent: 50,
        toOdometerKm: 1_200,
        toFuelPercent: 100,
        reason: 'Xe hỏng',
        createdById: lanId,
      },
    });
    await movePayments(october.id, '2026-10-05T03:00:00.000Z');
    await addPayment(october.id, 200_000, '2026-10-15T03:00:00.000Z');
    const view = await revenue('granularity=DAY&period=2026-10');
    expect(view.byVehicle).toEqual([
      { vehicle: { id: fleet.vehicleIds[1], plate: '43R1-100.02' }, totalVnd: 450_000 },
      { vehicle: { id: fleet.vehicleIds[2], plate: '43R1-100.03' }, totalVnd: 200_000 },
    ]);
    expect(view.byStaff).toEqual([
      { user: { id: lanId, displayName: expect.any(String) as string }, totalVnd: 650_000 },
    ]);
  });

  it('sums a year by month and all years by year', async () => {
    const year = await revenue('granularity=MONTH&period=2026');
    expect(year.buckets.map((entry) => entry.period)).toHaveLength(12);
    expect(bucket(year, '2026-11')?.totalVnd).toBe(450_000);
    const years = await revenue('granularity=YEAR');
    expect(years.period).toBeNull();
    expect(bucket(years, '2026')).toBeDefined();
  });

  it('lists the payments of a range for the CSV, with the bike of the time', async () => {
    const list = (
      await owner.get('/api/v1/revenue/payments?from=2026-11-01&to=2026-11-30').expect(200)
    ).body as RevenuePaymentList;
    expect(list.data.map((row) => row.amountVnd)).toEqual([450_000, 100_000, -100_000]);
    for (const row of list.data) {
      expect(row).toMatchObject({
        contract: { id: november.id, paperNumber: november.paperNumber },
        customer: { id: fleet.customerId },
        vehicle: { id: fleet.vehicleIds[0], plate: '43R1-100.01' },
        receivedBy: { id: lanId },
      });
    }
  });

  it('lists discounts, surcharges and give-backs, filtered by staff', async () => {
    const discounted = await rental(0, 420_000, 'Khách quen');
    const today = shopDateOf(new Date());
    const rows = async (query: string) =>
      (
        (
          await owner
            .get(`/api/v1/revenue/adjustments?from=2026-11-01&to=${today}${query}`)
            .expect(200)
        ).body as AdjustmentList
      ).data;
    const all = await rows('');
    expect(all).toContainEqual(
      expect.objectContaining({
        kind: 'DISCOUNT',
        line: 'RENT',
        amountVnd: 30_000,
        reason: 'Khách quen',
        contract: { id: discounted.id, paperNumber: discounted.paperNumber },
      }),
    );
    expect(all).toContainEqual(
      expect.objectContaining({
        kind: 'GIVE_BACK',
        line: 'RENT',
        amountVnd: 100_000,
        reason: 'Trả sớm',
      }),
    );
    const ownerId = (await prisma.user.findUniqueOrThrow({ where: { username: 'chu' } })).id;
    expect(await rows(`&userId=${ownerId}`)).toEqual([]);
  });

  it('keeps revenue from staff', async () => {
    await lan.get('/api/v1/revenue?granularity=YEAR').expect(403);
    await lan.get('/api/v1/revenue/payments?from=2026-11-01&to=2026-11-30').expect(403);
    await lan.get('/api/v1/revenue/adjustments?from=2026-11-01&to=2026-11-30').expect(403);
  });

  it('refuses a range longer than 366 days', async () => {
    await owner.get('/api/v1/revenue/payments?from=2025-01-01&to=2026-01-02').expect(400);
  });
});
