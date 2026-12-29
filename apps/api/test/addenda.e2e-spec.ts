import { randomUUID } from 'node:crypto';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { CalendarResponse } from '@motorent/contracts/calendar';
import type { Contract } from '@motorent/contracts/contracts';
import type { HoldCheckResponse } from '@motorent/contracts/holds';
import { PrismaService } from '../src/database/prisma.service';
import { createTestApp, csrf, loginAgent } from './support/http';
import { seedFleet, type SeededFleet } from './support/seed-fleet';
import { seedUser } from './support/seed-user';

type Agent = Awaited<ReturnType<typeof loginAgent>>;
type Problem = { code: string; errors?: { field?: string; message?: string }[] };

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;
/** The Lead's day price: short rentals cost this much a day (spec §6.3.2). */
const LEAD_DAY_VND = 150_000;
const iso = (date: Date) => date.toISOString();

describe('Contract addenda (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let staff: Agent;
  let fleet: SeededFleet;
  let riderA1: string;
  let bigModelVehicleId: string;
  let paperSeq = 0;
  /** Every rental here was picked up a day ago, for three days. */
  let pickupAt: Date;
  let returnAt: Date;

  const vehicle = (index: number) => fleet.vehicleIds[index] ?? '';
  const later = (from: Date, ms: number) => new Date(from.getTime() + ms);
  const problem = (text: string) => JSON.parse(text) as Problem;
  const fieldOf = (text: string) => problem(text).errors?.[0]?.field;
  const auditRow = (action: string, entityId: string) =>
    prisma.auditLog.findFirst({ where: { action, entityId }, orderBy: { createdAt: 'desc' } });

  const rentOn = async (vehicleId: string): Promise<Contract> =>
    (
      await staff
        .post('/api/v1/contracts')
        .set(csrf)
        .send({
          requestId: randomUUID(),
          holdId: null,
          paperNumber: `P5-${(paperSeq += 1).toString().padStart(4, '0')}`,
          customerId: fleet.customerId,
          driverIds: [riderA1],
          vehicleId,
          pickupAt: iso(pickupAt),
          returnAt: iso(returnAt),
          delivery: null,
          paperRentVnd: 3 * LEAD_DAY_VND,
          paperDeliveryFeeVnd: 0,
          adjustmentReason: '',
          deposit: { amountVnd: 2_000_000, method: 'CASH' },
          payment: { rentVnd: 3 * LEAD_DAY_VND, method: 'CASH', foreignCash: null },
          itemsGiven: { helmets: 2, raincoats: 1, registrationCopy: true },
          pickupOdometerKm: 1_250,
          fuelPercent: 50,
          unlicensedAcknowledged: false,
          note: '',
          acknowledgeConflicts: false,
        })
        .expect(201)
    ).body as Contract;

  const extensionOf = (extra: object = {}) => ({
    requestId: randomUUID(),
    newReturnAt: iso(later(pickupAt, 5 * DAY_MS)),
    paperExtraVnd: 2 * LEAD_DAY_VND,
    adjustmentReason: '',
    payment: { rentVnd: 2 * LEAD_DAY_VND, method: 'CASH', foreignCash: null },
    note: '',
    acknowledgeConflicts: false,
    ...extra,
  });
  const extend = (id: string, body: object) =>
    staff.post(`/api/v1/contracts/${id}/extensions`).set(csrf).send(body);

  const swapOf = (toVehicleId: string, extra: object = {}) => ({
    requestId: randomUUID(),
    toVehicleId,
    swappedAt: iso(new Date(Date.now() - 2 * HOUR_MS)),
    fromOdometerKm: 1_300,
    fromFuelPercent: 25,
    toOdometerKm: 5_000,
    toFuelPercent: 100,
    reason: 'Xe chết máy',
    sendOldToMaintenance: true,
    unlicensedAcknowledged: false,
    acknowledgeConflicts: false,
    ...extra,
  });
  const swap = (id: string, body: object) =>
    staff.post(`/api/v1/contracts/${id}/swaps`).set(csrf).send(body);

  const check = async (vehicleId: string, from: Date, to: Date, contractId: string | null) =>
    (
      (
        await staff
          .post('/api/v1/holds/check')
          .set(csrf)
          .send({ vehicleId, pickupAt: iso(from), returnAt: iso(to), holdId: null, contractId })
          .expect(200)
      ).body as HoldCheckResponse
    ).conflicts;
  const calendarEntriesOf = async (contractId: string) =>
    (
      (
        await staff
          .get('/api/v1/calendar')
          .query({ from: iso(later(pickupAt, -DAY_MS)), to: iso(later(pickupAt, 7 * DAY_MS)) })
          .expect(200)
      ).body as CalendarResponse
    ).entries.filter((entry) => entry.kind === 'CONTRACT' && entry.contractId === contractId);

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    await seedUser(prisma, { username: 'mai', password: 'staff-password-5', role: 'STAFF' });
    staff = await loginAgent(app, 'mai', 'staff-password-5');
    fleet = await seedFleet(prisma, [
      '43B1-500.01',
      '43B1-500.02',
      '43B1-500.03',
      '43B1-500.04',
      '43B1-500.05',
      '43B1-500.06',
      '43B1-500.07',
      '43B1-500.08',
      '43B1-500.09',
      '43B1-500.10',
    ]);
    await prisma.customer.update({
      where: { id: fleet.customerId },
      data: { documentType: 'PASSPORT', documentNumber: 'C7654321', documentKey: 'C7654321' },
    });
    riderA1 = (
      await prisma.driver.create({
        data: {
          customerId: fleet.customerId,
          fullName: 'Tom Smith',
          licenseClass: 'A1',
          licenseNumber: '790123455555',
          licenseIssuedOn: new Date('2020-01-02T00:00:00.000Z'),
        },
      })
    ).id;
    const bigModel = await prisma.bikeModel.create({
      data: {
        name: 'Honda SH 160',
        slug: `honda-sh-160-${randomUUID().slice(0, 8)}`,
        type: 'SCOOTER',
        licenseClass: 'A',
        engineCc: 160,
        dayVnd: 250_000,
        weekVnd: 1_500_000,
        monthVnd: 4_500_000,
        hourVnd: 50_000,
        depositVnd: 3_000_000,
      },
    });
    bigModelVehicleId = (
      await prisma.vehicle.create({
        data: {
          plate: '43B1-600.01',
          plateKey: '43B160001',
          bikeModelId: bigModel.id,
          locationId: fleet.locationId,
          color: 'BLACK',
          purchasedOn: new Date('2026-11-02T00:00:00.000Z'),
          purchaseCondition: 'NEW',
          odometerKm: 50,
        },
      })
    ).id;
    pickupAt = new Date(Date.now() - DAY_MS);
    returnAt = later(pickupAt, 3 * DAY_MS);
  });

  afterAll(async () => {
    await app.close();
  });

  it('extends a rental: listed and paper extra, the payment due, a log, the new return on the calendar', async () => {
    const contract = await rentOn(vehicle(0));
    const body = extensionOf();
    const extended = (await extend(contract.id, body).expect(201)).body as Contract;
    expect(extended.listedRentVnd).toBe(5 * LEAD_DAY_VND);
    expect(extended.paperRentVnd).toBe(5 * LEAD_DAY_VND);
    expect(extended.returnAt).toBe(body.newReturnAt);
    expect(extended.extensions).toEqual([
      expect.objectContaining({
        previousReturnAt: iso(returnAt),
        newReturnAt: body.newReturnAt,
        listedExtraVnd: 300_000,
        paperExtraVnd: 300_000,
      }),
    ]);
    expect(extended.rentPaidVnd).toBe(750_000);
    expect(extended.rentOwingVnd).toBe(0);
    expect(await auditRow('CONTRACT_EXTENDED', extended.extensions[0]?.id ?? '')).not.toBeNull();
    expect(await calendarEntriesOf(contract.id)).toEqual([
      expect.objectContaining({ returnAt: body.newReturnAt, segment: 0, returned: false }),
    ]);
  });

  it('asks a reason for an extension below the listed price, and keeps it on the extension', async () => {
    const contract = await rentOn(vehicle(1));
    const lower = extensionOf({
      paperExtraVnd: 250_000,
      payment: { rentVnd: 250_000, method: 'CASH', foreignCash: null },
    });
    const refused = await extend(contract.id, lower).expect(422);
    expect(problem(refused.text).code).toBe('ADJUSTMENT_REASON_REQUIRED');
    const extended = (
      await extend(contract.id, { ...lower, adjustmentReason: 'Khách quen' }).expect(201)
    ).body as Contract;
    expect(extended.adjustments).toEqual([
      { line: 'RENT', kind: 'DISCOUNT', amountVnd: 50_000, reason: 'Khách quen' },
    ]);
    expect(extended.paperRentVnd).toBe(700_000);
  });

  it("warns when an extension runs into another guest's hold", async () => {
    const contract = await rentOn(vehicle(2));
    const ana = await prisma.customer.create({
      data: { fullName: 'Ana Lima', phone: '+351 912 345 678', phoneKey: '351912345678' },
    });
    await staff
      .post('/api/v1/holds')
      .set(csrf)
      .send({
        vehicleId: vehicle(2),
        customerId: ana.id,
        pickupAt: iso(later(returnAt, 2 * HOUR_MS)),
        returnAt: iso(later(returnAt, DAY_MS)),
        delivery: null,
        note: '',
        acknowledgeConflicts: false,
      })
      .expect(201);
    const body = extensionOf();
    const conflicts = await check(vehicle(2), returnAt, new Date(body.newReturnAt), contract.id);
    expect(conflicts).toEqual([
      expect.objectContaining({ kind: 'HOLD', customerName: 'Ana Lima' }),
    ]);
    const refused = await extend(contract.id, body).expect(409);
    expect(problem(refused.text).code).toBe('SCHEDULE_CONFLICT');
    await extend(contract.id, { ...body, acknowledgeConflicts: true }).expect(201);
  });

  it('refuses a return no later than the current one; the same request twice is one extension', async () => {
    const contract = await rentOn(vehicle(3));
    const same = await extend(contract.id, extensionOf({ newReturnAt: iso(returnAt) })).expect(422);
    expect(problem(same.text).code).toBe('EXTENSION_NOT_LATER');
    expect(fieldOf(same.text)).toBe('newReturnAt');
    const body = extensionOf();
    await extend(contract.id, body).expect(201);
    const again = (await extend(contract.id, body).expect(200)).body as Contract;
    expect(again.extensions).toHaveLength(1);
    expect(again.payments.filter((payment) => payment.category === 'RENT')).toHaveLength(2);
  });

  it('answers two copies of an extension sent at once with the one addendum', async () => {
    const contract = await rentOn(vehicle(7));
    const body = extensionOf();
    const answers = await Promise.all([extend(contract.id, body), extend(contract.id, body)]);
    expect(answers.map((answer) => answer.status).sort()).toEqual([200, 201]);
    expect(await prisma.contractExtension.count({ where: { contractId: contract.id } })).toBe(1);
  });

  it('answers two copies of a swap sent at once with the one swap', async () => {
    const contract = await rentOn(vehicle(8));
    const body = swapOf(vehicle(9));
    const answers = await Promise.all([swap(contract.id, body), swap(contract.id, body)]);
    expect(answers.map((answer) => answer.status).sort()).toEqual([200, 201]);
    expect(await prisma.vehicleSwap.count({ where: { contractId: contract.id } })).toBe(1);
  });

  it('swaps the bike: the old one is free from the swap, the new one busy to the return, odometers and maintenance', async () => {
    const contract = await rentOn(vehicle(4));
    const body = swapOf(vehicle(5));
    const swapped = (await swap(contract.id, body).expect(201)).body as Contract;
    expect(swapped.vehicle.id).toBe(vehicle(5));
    expect(swapped.handoverOdometerKm).toBe(5_000);
    expect(swapped.pricedModelId).toBe(fleet.bikeModelId);
    expect(swapped.swaps).toEqual([
      expect.objectContaining({
        fromVehicle: expect.objectContaining({ id: vehicle(4) }) as unknown,
        toVehicle: expect.objectContaining({ id: vehicle(5) }) as unknown,
        swappedAt: body.swappedAt,
        reason: 'Xe chết máy',
      }),
    ]);
    const old = await prisma.vehicle.findUniqueOrThrow({ where: { id: vehicle(4) } });
    expect(old).toMatchObject({ odometerKm: 1_300, technicalStatus: 'IN_MAINTENANCE' });
    expect((await prisma.vehicle.findUniqueOrThrow({ where: { id: vehicle(5) } })).odometerKm).toBe(
      5_000,
    );
    const now = new Date();
    const oldConflicts = await check(vehicle(4), now, later(now, HOUR_MS), null);
    expect(oldConflicts.map((conflict) => conflict.kind)).not.toContain('CONTRACT');
    const newConflicts = await check(vehicle(5), now, later(now, HOUR_MS), null);
    expect(newConflicts).toContainEqual(
      expect.objectContaining({ kind: 'CONTRACT', contractId: contract.id }),
    );
    const entries = await calendarEntriesOf(contract.id);
    expect(entries).toEqual([
      expect.objectContaining({ vehicleId: vehicle(4), segment: 0, returnAt: body.swappedAt }),
      expect.objectContaining({ vehicleId: vehicle(5), segment: 1, pickupAt: body.swappedAt }),
    ]);
    expect(await auditRow('VEHICLE_SWAPPED', swapped.swaps[0]?.id ?? '')).not.toBeNull();
    const again = (await swap(contract.id, body).expect(200)).body as Contract;
    expect(again.swaps).toHaveLength(1);
  });

  it('asks the undertaking when the new bike needs a higher licence; refuses the same bike, a time before the handover, and a returned contract', async () => {
    const contract = await rentOn(vehicle(6));
    const unlicensed = await swap(contract.id, swapOf(bigModelVehicleId)).expect(422);
    expect(problem(unlicensed.text).code).toBe('UNLICENSED_NOT_ACKNOWLEDGED');
    const sameBike = await swap(contract.id, swapOf(vehicle(6))).expect(422);
    expect(problem(sameBike.text).code).toBe('SWAP_SAME_VEHICLE');
    const tooEarly = await swap(
      contract.id,
      swapOf(bigModelVehicleId, {
        swappedAt: iso(later(pickupAt, -HOUR_MS)),
        unlicensedAcknowledged: true,
      }),
    ).expect(422);
    expect(problem(tooEarly.text).code).toBe('TIME_OUT_OF_RANGE');
    expect(fieldOf(tooEarly.text)).toBe('swappedAt');
    const below = await swap(
      contract.id,
      swapOf(bigModelVehicleId, { fromOdometerKm: 1_000, unlicensedAcknowledged: true }),
    ).expect(422);
    expect(problem(below.text).code).toBe('ODOMETER_BELOW_HANDOVER');
    expect(fieldOf(below.text)).toBe('fromOdometerKm');
    await prisma.contract.update({ where: { id: contract.id }, data: { status: 'RETURNED' } });
    const closed = await extend(contract.id, extensionOf()).expect(409);
    expect(problem(closed.text).code).toBe('CONTRACT_NOT_ACTIVE');
    const closedSwap = await swap(
      contract.id,
      swapOf(bigModelVehicleId, { unlicensedAcknowledged: true }),
    ).expect(409);
    expect(problem(closedSwap.text).code).toBe('CONTRACT_NOT_ACTIVE');
  });
});
