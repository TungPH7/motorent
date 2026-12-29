import { randomUUID } from 'node:crypto';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { CalendarResponse } from '@motorent/contracts/calendar';
import type { Contract, ContractListResponse } from '@motorent/contracts/contracts';
import type { HoldCheckResponse } from '@motorent/contracts/holds';
import { PrismaService } from '../src/database/prisma.service';
import { createTestApp, csrf, loginAgent } from './support/http';
import { seedFleet, type SeededFleet } from './support/seed-fleet';
import { seedUser } from './support/seed-user';

type Agent = Awaited<ReturnType<typeof loginAgent>>;
type Problem = { code: string; errors?: { field?: string; message?: string }[] };

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;
/** The Lead's day price: short rentals cost this much a day (spec §6.3.2). */
const LEAD_DAY_VND = 150_000;
const DEPOSIT_VND = 2_000_000;
const iso = (date: Date) => date.toISOString();
const later = (from: Date, ms: number) => new Date(from.getTime() + ms);

describe('Contract returns (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let staff: Agent;
  let fleet: SeededFleet;
  let rider: string;
  let bigModelVehicleId: string;
  let lostHelmetId: string;
  let paperSeq = 0;
  let vehicleSeq = 0;

  const problem = (text: string) => JSON.parse(text) as Problem;
  const fieldOf = (text: string) => problem(text).errors?.[0]?.field;
  /** A return a minute ago, on a whole minute: late minutes are then exact. */
  const returnTime = () => new Date(Math.floor(Date.now() / MINUTE_MS) * MINUTE_MS - MINUTE_MS);
  const nextVehicle = () => fleet.vehicleIds[vehicleSeq++] ?? '';

  /** A three-day Lead rental paid in full that is due back `lateMinutes` before `returnedAt`. */
  const rent = async (
    returnedAt: Date,
    lateMinutes: number,
    extra: Record<string, unknown> = {},
  ): Promise<Contract> => {
    const returnAt = later(returnedAt, -lateMinutes * MINUTE_MS);
    return (
      await staff
        .post('/api/v1/contracts')
        .set(csrf)
        .send({
          requestId: randomUUID(),
          holdId: null,
          paperNumber: `R5-${(paperSeq += 1).toString().padStart(4, '0')}`,
          customerId: fleet.customerId,
          driverIds: [rider],
          vehicleId: nextVehicle(),
          pickupAt: iso(later(returnAt, -3 * DAY_MS)),
          returnAt: iso(returnAt),
          delivery: null,
          paperRentVnd: 3 * LEAD_DAY_VND,
          paperDeliveryFeeVnd: 0,
          adjustmentReason: '',
          deposit: { amountVnd: DEPOSIT_VND, method: 'CASH' },
          payment: { rentVnd: 3 * LEAD_DAY_VND, method: 'CASH', foreignCash: null },
          itemsGiven: { helmets: 2, raincoats: 1, registrationCopy: true },
          pickupOdometerKm: 1_250,
          fuelPercent: 50,
          unlicensedAcknowledged: false,
          note: '',
          acknowledgeConflicts: true,
          ...extra,
        })
        .expect(201)
    ).body as Contract;
  };

  const returnOf = (returnedAt: Date, extra: Record<string, unknown> = {}) => ({
    requestId: randomUUID(),
    returnedAt: iso(returnedAt),
    odometerKm: 1_400,
    fuelPercent: 50,
    itemsBack: { helmets: 2, raincoats: 1, registrationCopy: true },
    condition: '',
    pickup: null,
    paperPickupFeeVnd: 0,
    paperLateFeeVnd: 0,
    adjustmentReason: '',
    feeItems: [],
    damages: [],
    rentRefund: null,
    depositRefundMethod: 'CASH',
    payment: { method: 'CASH', foreignCash: null },
    note: '',
    ...extra,
  });
  const takeBack = (id: string, body: object) =>
    staff.post(`/api/v1/contracts/${id}/return`).set(csrf).send(body);
  const paymentsAfterHandover = (contract: Contract) =>
    contract.payments
      .filter((payment) => !(payment.category === 'RENT' && payment.amountVnd === 3 * LEAD_DAY_VND))
      .map(({ category, amountVnd, method }) => ({ category, amountVnd, method }));
  const movements = (contract: Contract) =>
    contract.depositMovements.map(({ kind, amountVnd, method }) => ({ kind, amountVnd, method }));

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    await seedUser(prisma, { username: 'thuy', password: 'staff-password-6', role: 'STAFF' });
    staff = await loginAgent(app, 'thuy', 'staff-password-6');
    fleet = await seedFleet(
      prisma,
      Array.from(
        { length: 16 },
        (_, index) => `43B1-700.${(index + 1).toString().padStart(2, '0')}`,
      ),
    );
    await prisma.customer.update({
      where: { id: fleet.customerId },
      data: { documentType: 'PASSPORT', documentNumber: 'D2468024', documentKey: 'D2468024' },
    });
    rider = (
      await prisma.driver.create({
        data: {
          customerId: fleet.customerId,
          fullName: 'Jane Smith',
          licenseClass: 'A',
          licenseNumber: '790123466666',
          licenseIssuedOn: new Date('2019-04-02T00:00:00.000Z'),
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
          plate: '43B1-800.01',
          plateKey: '43B180001',
          bikeModelId: bigModel.id,
          locationId: fleet.locationId,
          color: 'BLACK',
          purchasedOn: new Date('2026-11-02T00:00:00.000Z'),
          purchaseCondition: 'NEW',
          odometerKm: 50,
        },
      })
    ).id;
    lostHelmetId = (await prisma.feeItem.create({ data: { name: 'Mất mũ', amountVnd: 100_000 } }))
      .id;
  });

  afterAll(async () => {
    await app.close();
  });

  it('takes a bike back on time: no fee, the whole deposit back, the bike free, the rental listed as returned', async () => {
    const returnedAt = returnTime();
    const contract = await rent(returnedAt, 0);
    const returned = (await takeBack(contract.id, returnOf(returnedAt)).expect(201))
      .body as Contract;
    expect(paymentsAfterHandover(returned)).toEqual([]);
    expect(movements(returned)).toEqual([
      { kind: 'RECEIVED', amountVnd: DEPOSIT_VND, method: 'CASH' },
      { kind: 'REFUNDED', amountVnd: DEPOSIT_VND, method: 'CASH' },
    ]);
    expect(returned.status).toBe('RETURNED');
    expect(returned.deposit.heldVnd).toBe(0);
    expect(returned.return).toMatchObject({ returnedAt: iso(returnedAt), odometerKm: 1_400 });
    expect(
      (await prisma.vehicle.findUniqueOrThrow({ where: { id: contract.vehicle.id } })).odometerKm,
    ).toBe(1_400);
    const now = new Date();
    const { conflicts } = (
      await staff
        .post('/api/v1/holds/check')
        .set(csrf)
        .send({
          vehicleId: contract.vehicle.id,
          pickupAt: iso(now),
          returnAt: iso(later(now, HOUR_MS)),
          holdId: null,
        })
        .expect(200)
    ).body as HoldCheckResponse;
    expect(conflicts.map((conflict) => conflict.kind)).not.toContain('CONTRACT');
    const list = (await staff.get('/api/v1/contracts').query({ status: 'RETURNED' }).expect(200))
      .body as ContractListResponse;
    expect(list.data.map((row) => row.id)).toContain(contract.id);
    expect(
      await prisma.auditLog.findFirst({ where: { action: 'CONTRACT_RETURNED' } }),
    ).not.toBeNull();
  });

  it('charges a return 3 hours late, a lost helmet and the pickup, all from the deposit', async () => {
    const returnedAt = returnTime();
    const contract = await rent(returnedAt, 180);
    const returned = (
      await takeBack(
        contract.id,
        returnOf(returnedAt, {
          pickup: { address: 'Khách sạn Biển Xanh', distanceMeters: 3_400, estimateId: null },
          paperPickupFeeVnd: 15_000,
          paperLateFeeVnd: 90_000,
          feeItems: [{ feeItemId: lostHelmetId, quantity: 1 }],
        }),
      ).expect(201)
    ).body as Contract;
    expect(returned.return).toMatchObject({ listedLateFeeVnd: 90_000, listedPickupFeeVnd: 15_000 });
    expect(paymentsAfterHandover(returned)).toEqual([
      { category: 'LATE_FEE', amountVnd: 90_000, method: 'DEPOSIT' },
      { category: 'PICKUP', amountVnd: 15_000, method: 'DEPOSIT' },
      { category: 'DAMAGE', amountVnd: 100_000, method: 'DEPOSIT' },
    ]);
    expect(returned.payments.at(-1)?.note).toContain('Mất mũ');
    expect(movements(returned)).toEqual([
      { kind: 'RECEIVED', amountVnd: DEPOSIT_VND, method: 'CASH' },
      { kind: 'DEDUCTED', amountVnd: 205_000, method: 'CASH' },
      { kind: 'REFUNDED', amountVnd: 1_795_000, method: 'CASH' },
    ]);
  });

  it('does not charge 59 minutes late, and charges 61 minutes as two hours', async () => {
    const onTime = returnTime();
    const almost = await rent(onTime, 59);
    const free = (await takeBack(almost.id, returnOf(onTime)).expect(201)).body as Contract;
    expect(free.return?.listedLateFeeVnd).toBe(0);
    const over = await rent(onTime, 61);
    const charged = (
      await takeBack(over.id, returnOf(onTime, { paperLateFeeVnd: 60_000 })).expect(201)
    ).body as Contract;
    expect(charged.return?.listedLateFeeVnd).toBe(60_000);
  });

  it('needs a reason for a late fee on paper below the listed one', async () => {
    const returnedAt = returnTime();
    const contract = await rent(returnedAt, 180);
    const lower = returnOf(returnedAt, { paperLateFeeVnd: 60_000 });
    const refused = await takeBack(contract.id, lower).expect(422);
    expect(problem(refused.text).code).toBe('ADJUSTMENT_REASON_REQUIRED');
    const returned = (
      await takeBack(contract.id, { ...lower, adjustmentReason: 'Khách quen' }).expect(201)
    ).body as Contract;
    expect(returned.adjustments).toContainEqual({
      line: 'LATE_FEE',
      kind: 'DISCOUNT',
      amountVnd: 30_000,
      reason: 'Khách quen',
    });
  });

  it('lets the guest pay what the deposit does not cover, and refunds a transfer deposit in cash', async () => {
    const returnedAt = returnTime();
    const contract = await rent(returnedAt, 0, {
      deposit: { amountVnd: DEPOSIT_VND, method: 'TRANSFER' },
    });
    const returned = (
      await takeBack(
        contract.id,
        returnOf(returnedAt, { damages: [{ description: 'Vỡ đèn', amountVnd: 2_500_000 }] }),
      ).expect(201)
    ).body as Contract;
    expect(paymentsAfterHandover(returned)).toEqual([
      { category: 'DAMAGE', amountVnd: 2_000_000, method: 'DEPOSIT' },
      { category: 'DAMAGE', amountVnd: 500_000, method: 'CASH' },
    ]);
    expect(movements(returned).map((movement) => movement.kind)).not.toContain('REFUNDED');
    expect(returned.deposit.heldVnd).toBe(0);
  });

  it('refunds rent on an early return only with a reason', async () => {
    const returnedAt = returnTime();
    const contract = await rent(returnedAt, 0);
    await takeBack(
      contract.id,
      returnOf(returnedAt, { rentRefund: { amountVnd: 100_000, reason: ' ' } }),
    ).expect(400);
    const returned = (
      await takeBack(
        contract.id,
        returnOf(returnedAt, { rentRefund: { amountVnd: 100_000, reason: 'Trả sớm' } }),
      ).expect(201)
    ).body as Contract;
    expect(paymentsAfterHandover(returned)).toEqual([
      { category: 'RENT', amountVnd: -100_000, method: 'CASH' },
    ]);
    expect(returned.rentPaidVnd).toBe(350_000);
    // The return settled the rent: what was given back is not owed again.
    expect(returned.rentOwingVnd).toBe(0);
  });

  it('charges the rent of a started period still unpaid', async () => {
    const returnedAt = returnTime();
    const pickupAt = later(returnedAt, -35 * DAY_MS);
    const contract = await rent(returnedAt, 0, {
      pickupAt: iso(pickupAt),
      returnAt: iso(later(pickupAt, 45 * DAY_MS)),
      paperRentVnd: 3_750_000,
      payment: { rentVnd: 2_500_000, method: 'CASH', foreignCash: null },
    });
    const returned = (await takeBack(contract.id, returnOf(returnedAt)).expect(201))
      .body as Contract;
    expect(
      returned.payments
        .slice(1)
        .map(({ category, amountVnd, method }) => ({ category, amountVnd, method })),
    ).toEqual([{ category: 'RENT', amountVnd: 1_250_000, method: 'DEPOSIT' }]);
    expect(movements(returned).at(-1)).toEqual({
      kind: 'REFUNDED',
      amountVnd: 750_000,
      method: 'CASH',
    });
    expect(returned.rentOwingVnd).toBe(0);
  });

  it('after a swap, checks the km against the new bike and prices the late fee by the first model', async () => {
    const returnedAt = returnTime();
    const contract = await rent(returnedAt, 120);
    await staff
      .post(`/api/v1/contracts/${contract.id}/swaps`)
      .set(csrf)
      .send({
        requestId: randomUUID(),
        toVehicleId: bigModelVehicleId,
        swappedAt: iso(later(new Date(contract.pickupAt), DAY_MS)),
        fromOdometerKm: 1_300,
        fromFuelPercent: 50,
        toOdometerKm: 5_000,
        toFuelPercent: 100,
        reason: 'Xe chết máy',
        sendOldToMaintenance: false,
        unlicensedAcknowledged: false,
        acknowledgeConflicts: true,
      })
      .expect(201);
    const below = await takeBack(contract.id, returnOf(returnedAt, { odometerKm: 4_999 })).expect(
      422,
    );
    expect(problem(below.text).code).toBe('ODOMETER_BELOW_HANDOVER');
    expect(fieldOf(below.text)).toBe('odometerKm');
    const returned = (
      await takeBack(
        contract.id,
        returnOf(returnedAt, { odometerKm: 5_100, paperLateFeeVnd: 60_000 }),
      ).expect(201)
    ).body as Contract;
    expect(returned.return?.listedLateFeeVnd).toBe(60_000);
    expect(
      (await prisma.vehicle.findUniqueOrThrow({ where: { id: bigModelVehicleId } })).odometerKm,
    ).toBe(5_100);
  });

  it('returns once: the same request again is the same contract; a second return or a return before the handover is refused', async () => {
    const returnedAt = returnTime();
    const contract = await rent(returnedAt, 0);
    const body = returnOf(returnedAt);
    await takeBack(contract.id, body).expect(201);
    const again = (await takeBack(contract.id, body).expect(200)).body as Contract;
    expect(again.status).toBe('RETURNED');
    expect(await prisma.contractReturn.count({ where: { contractId: contract.id } })).toBe(1);
    const second = await takeBack(contract.id, returnOf(returnedAt)).expect(409);
    expect(problem(second.text).code).toBe('CONTRACT_NOT_ACTIVE');
    const other = await rent(returnedAt, 0);
    const early = await takeBack(
      other.id,
      returnOf(later(new Date(other.pickupAt), -HOUR_MS)),
    ).expect(422);
    expect(problem(early.text).code).toBe('TIME_OUT_OF_RANGE');
    expect(fieldOf(early.text)).toBe('returnedAt');
  });

  it('answers two copies of a return sent at once with the one return', async () => {
    const returnedAt = returnTime();
    const contract = await rent(returnedAt, 0);
    const body = returnOf(returnedAt);
    const answers = await Promise.all([takeBack(contract.id, body), takeBack(contract.id, body)]);
    expect(answers.map((answer) => answer.status).sort()).toEqual([200, 201]);
    expect(await prisma.contractReturn.count({ where: { contractId: contract.id } })).toBe(1);
  });

  it('shows a returned rental on the calendar up to its real return', async () => {
    const returnedAt = returnTime();
    const contract = await rent(later(returnedAt, 2 * HOUR_MS), 0);
    await takeBack(contract.id, returnOf(returnedAt)).expect(201);
    const calendar = (
      await staff
        .get('/api/v1/calendar')
        .query({ from: iso(later(returnedAt, -4 * DAY_MS)), to: iso(later(returnedAt, DAY_MS)) })
        .expect(200)
    ).body as CalendarResponse;
    expect(
      calendar.entries.filter(
        (entry) => entry.kind === 'CONTRACT' && entry.contractId === contract.id,
      ),
    ).toEqual([
      expect.objectContaining({ returned: true, overdue: false, returnAt: iso(returnedAt) }),
    ]);
  });
});
