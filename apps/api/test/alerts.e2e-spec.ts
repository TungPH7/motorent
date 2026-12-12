import { randomUUID } from 'node:crypto';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { Alert, AlertList, ContractBookList } from '@motorent/contracts/alerts';
import type { CashPeriod } from '@motorent/contracts/cash';
import type { Contract } from '@motorent/contracts/contracts';
import { PrismaService } from '../src/database/prisma.service';
import { createTestApp, csrf, loginAgent } from './support/http';
import { seedFleet, type SeededFleet } from './support/seed-fleet';
import { seedUser } from './support/seed-user';

type Agent = Awaited<ReturnType<typeof loginAgent>>;
type Problem = { code: string };

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;
const iso = (date: Date) => date.toISOString();
const minuteNow = () => new Date(Math.floor(Date.now() / MINUTE_MS) * MINUTE_MS);
const RECORDED_KM = 1_200;

describe('Alerts (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let owner: Agent;
  let staff: Agent;
  let otherStaff: Agent;
  let fleet: SeededFleet;
  let rider: string;
  let paperSeq = 0;
  let daySeq = 0;

  const problem = (text: string) => JSON.parse(text) as Problem;
  const alerts = async (agent: Agent) =>
    ((await agent.get('/api/v1/alerts').expect(200)).body as AlertList).data;
  const ofKind = <K extends Alert['kind']>(list: Alert[], kind: K) =>
    list.filter((alert): alert is Extract<Alert, { kind: K }> => alert.kind === kind);

  /** A three-day rental on its own days, so rentals never clash; the paper number is given. */
  function rental(
    agent: Agent,
    extra: { paperNumber?: string; vehicle?: number; pickupOdometerKm?: number } = {},
  ) {
    const start = minuteNow().getTime() + (daySeq += 4) * DAY_MS;
    return agent
      .post('/api/v1/contracts')
      .set(csrf)
      .send({
        requestId: randomUUID(),
        holdId: null,
        paperNumber: extra.paperNumber ?? `AL-${(paperSeq += 1).toString().padStart(4, '0')}`,
        customerId: fleet.customerId,
        driverIds: [rider],
        vehicleId: fleet.vehicleIds[extra.vehicle ?? 0] ?? '',
        pickupAt: iso(new Date(start)),
        returnAt: iso(new Date(start + 3 * DAY_MS)),
        delivery: null,
        paperRentVnd: 450_000,
        paperDeliveryFeeVnd: 0,
        adjustmentReason: '',
        deposit: { amountVnd: 2_000_000, method: 'CASH' },
        payment: { rentVnd: 450_000, method: 'CASH', foreignCash: null },
        itemsGiven: { helmets: 1, raincoats: 0, registrationCopy: true },
        pickupOdometerKm: extra.pickupOdometerKm ?? RECORDED_KM,
        fuelPercent: 100,
        unlicensedAcknowledged: false,
        note: '',
        acknowledgeConflicts: true,
      });
  }
  const created = async (agent: Agent, extra: Parameters<typeof rental>[1] = {}) =>
    (await rental(agent, extra).expect(201)).body as Contract;
  /** Moves a rental's pick-up to yesterday, so it can be swapped or returned now. */
  const startedYesterday = (id: string) =>
    prisma.contract.update({
      where: { id },
      data: { pickupAt: new Date(minuteNow().getTime() - DAY_MS) },
    });
  const setOdometer = (vehicle: number, km: number) =>
    prisma.vehicle.update({
      where: { id: fleet.vehicleIds[vehicle] ?? '' },
      data: { odometerKm: km },
    });

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    await seedUser(prisma, { username: 'chu', password: 'owner-password-1', role: 'OWNER' });
    await seedUser(prisma, { username: 'tuyet', password: 'staff-password-1', role: 'STAFF' });
    await seedUser(prisma, { username: 'uyen', password: 'staff-password-1', role: 'STAFF' });
    owner = await loginAgent(app, 'chu', 'owner-password-1');
    staff = await loginAgent(app, 'tuyet', 'staff-password-1');
    otherStaff = await loginAgent(app, 'uyen', 'staff-password-1');
    fleet = await seedFleet(prisma, ['43L1-100.01', '43L1-100.02', '43L1-100.03']);
    for (const index of [0, 1, 2]) await setOdometer(index, RECORDED_KM);
    await prisma.customer.update({
      where: { id: fleet.customerId },
      data: { documentType: 'PASSPORT', documentNumber: 'L7654321', documentKey: 'L7654321' },
    });
    rider = (
      await prisma.driver.create({
        data: {
          customerId: fleet.customerId,
          fullName: 'Zoe King',
          licenseClass: 'A',
          licenseNumber: '790123400003',
          licenseIssuedOn: new Date('2019-04-02T00:00:00.000Z'),
        },
      })
    ).id;
  });

  afterAll(async () => {
    await app.close();
  });

  it('tells everyone about a contract still missing photos two hours on', async () => {
    const late = await created(staff, { vehicle: 1 });
    const fresh = await created(staff, { vehicle: 1 });
    await prisma.contract.update({
      where: { id: late.id },
      data: { createdAt: new Date(Date.now() - 121 * MINUTE_MS) },
    });
    await prisma.contract.update({
      where: { id: fresh.id },
      data: { createdAt: new Date(Date.now() - 119 * MINUTE_MS) },
    });
    for (const agent of [staff, owner]) {
      const missing = ofKind(await alerts(agent), 'PHOTOS_MISSING');
      expect(missing).toContainEqual(
        expect.objectContaining({
          occasion: 'CONTRACT',
          contract: { id: late.id, paperNumber: late.paperNumber },
        }),
      );
      expect(missing.map((alert) => alert.contract.id)).not.toContain(fresh.id);
    }
    await startedYesterday(late.id);
    await staff
      .post(`/api/v1/contracts/${late.id}/return`)
      .set(csrf)
      .send({
        requestId: randomUUID(),
        returnedAt: iso(minuteNow()),
        odometerKm: 1_300,
        fuelPercent: 100,
        itemsBack: { helmets: 1, raincoats: 0, registrationCopy: true },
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
      })
      .expect(201);
    await prisma.contractReturn.update({
      where: { contractId: late.id },
      data: { createdAt: new Date(Date.now() - 121 * MINUTE_MS) },
    });
    expect(ofKind(await alerts(owner), 'PHOTOS_MISSING')).toContainEqual(
      expect.objectContaining({
        occasion: 'RETURN',
        contract: { id: late.id, paperNumber: late.paperNumber },
      }),
    );
  });

  it("tells the owner about km that differ from the bike's last, until seen", async () => {
    const off = await created(staff, { vehicle: 0, pickupOdometerKm: 1_250 });
    const mismatches = ofKind(await alerts(owner), 'ODOMETER_MISMATCH');
    expect(mismatches).toContainEqual(
      expect.objectContaining({
        occasion: 'HANDOVER',
        subjectId: off.id,
        recordedKm: RECORDED_KM,
        enteredKm: 1_250,
      }),
    );
    expect(ofKind(await alerts(staff), 'ODOMETER_MISMATCH')).toEqual([]);

    const ack = { kind: 'ODOMETER_MISMATCH', subjectId: off.id, note: 'Chủ tiệm chạy thử xe' };
    await staff.post('/api/v1/alerts/acknowledgements').set(csrf).send(ack).expect(403);
    await owner.post('/api/v1/alerts/acknowledgements').set(csrf).send(ack).expect(201);
    expect(ofKind(await alerts(owner), 'ODOMETER_MISMATCH').map((a) => a.subjectId)).not.toContain(
      off.id,
    );
    await owner.post('/api/v1/alerts/acknowledgements').set(csrf).send(ack).expect(200);

    await setOdometer(2, RECORDED_KM);
    const exact = await created(staff, { vehicle: 2, pickupOdometerKm: RECORDED_KM });
    expect(ofKind(await alerts(owner), 'ODOMETER_MISMATCH').map((a) => a.subjectId)).not.toContain(
      exact.id,
    );

    // A swap to a bike whose km on the new paper differ from what A2 holds for it.
    const now = minuteNow();
    await setOdometer(1, RECORDED_KM);
    const out = await created(staff, { vehicle: 2, pickupOdometerKm: RECORDED_KM });
    await startedYesterday(out.id);
    const swap = await staff
      .post(`/api/v1/contracts/${out.id}/swaps`)
      .set(csrf)
      .send({
        requestId: randomUUID(),
        toVehicleId: fleet.vehicleIds[1] ?? '',
        swappedAt: iso(new Date(now.getTime() - MINUTE_MS)),
        fromOdometerKm: RECORDED_KM + 50,
        fromFuelPercent: 50,
        toOdometerKm: RECORDED_KM + 7,
        toFuelPercent: 100,
        reason: 'Xe hỏng',
        sendOldToMaintenance: false,
        unlicensedAcknowledged: false,
        acknowledgeConflicts: true,
      })
      .expect(201);
    expect(swap.status).toBe(201);
    expect(ofKind(await alerts(owner), 'ODOMETER_MISMATCH')).toContainEqual(
      expect.objectContaining({
        occasion: 'SWAP',
        recordedKm: RECORDED_KM,
        enteredKm: RECORDED_KM + 7,
      }),
    );
  });

  it('finds the numbers skipped in a book, and lets the owner void one', async () => {
    await staff
      .post('/api/v1/contract-books')
      .set(csrf)
      .send({ prefix: 'T', firstNumber: 1, lastNumber: 50 })
      .expect(403);
    await owner
      .post('/api/v1/contract-books')
      .set(csrf)
      .send({ prefix: 'T', firstNumber: 1, lastNumber: 50 })
      .expect(201);
    for (const paperNumber of ['T-0001', 't2', 'T 0005']) {
      await created(staff, { paperNumber, vehicle: 2 });
    }
    const skipped = () =>
      alerts(owner).then((list) => ofKind(list, 'PAPER_NUMBER_MISSING')[0]?.numbers);
    expect(await skipped()).toEqual([3, 4]);
    expect(ofKind(await alerts(staff), 'PAPER_NUMBER_MISSING')).toEqual([]);

    const books = ((await owner.get('/api/v1/contract-books').expect(200)).body as ContractBookList)
      .data;
    const book = books[0];
    expect(book).toMatchObject({ prefix: 'T', usedCount: 3, highestUsed: 5, missing: [3, 4] });
    const voids = `/api/v1/contract-books/${book?.id ?? ''}/voids`;
    await owner.post(voids).set(csrf).send({ number: 3, reason: 'Viết hỏng' }).expect(201);
    expect(await skipped()).toEqual([4]);
    const used = await owner.post(voids).set(csrf).send({ number: 5, reason: 'x' }).expect(409);
    expect(problem(used.text).code).toBe('PAPER_NUMBER_USED');
    const outside = await owner.post(voids).set(csrf).send({ number: 51, reason: 'x' }).expect(422);
    expect(problem(outside.text).code).toBe('PAPER_NUMBER_OUTSIDE_BOOK');
    await owner.post(voids).set(csrf).send({ number: 3, reason: 'Viết hỏng' }).expect(200);

    const voided = await rental(staff, { paperNumber: 'T3', vehicle: 2 }).expect(409);
    expect(problem(voided.text).code).toBe('PAPER_NUMBER_VOIDED');
    const overlap = await owner
      .post('/api/v1/contract-books')
      .set(csrf)
      .send({ prefix: 't', firstNumber: 40, lastNumber: 60 })
      .expect(409);
    expect(problem(overlap.text).code).toBe('CONTRACT_BOOK_OVERLAP');
  });

  it('tells about cash left unclosed from an earlier day, and a closing to confirm', async () => {
    const contract = await created(otherStaff, { vehicle: 2 });
    const rent = await prisma.payment.findFirstOrThrow({ where: { contractId: contract.id } });
    await prisma.payment.update({
      where: { id: rent.id },
      data: { receivedAt: new Date(Date.now() - 2 * DAY_MS) },
    });
    const uyenId = (await prisma.user.findUniqueOrThrow({ where: { username: 'uyen' } })).id;
    const unclosed = (list: Alert[]) =>
      ofKind(list, 'CASH_NOT_CLOSED').map((alert) => alert.user.id);
    expect(unclosed(await alerts(otherStaff))).toEqual([uyenId]);
    expect(unclosed(await alerts(owner))).toContain(uyenId);
    expect(unclosed(await alerts(staff))).not.toContain(uyenId);

    const period = (await otherStaff.get('/api/v1/cash-closings/current').expect(200))
      .body as CashPeriod;
    await otherStaff
      .post('/api/v1/cash-closings')
      .set(csrf)
      .send({
        requestId: randomUUID(),
        expectedVnd: period.figures.expectedVnd,
        countedVnd: period.figures.expectedVnd - 5_000,
        note: 'Thiếu 5k',
      })
      .expect(201);
    expect(unclosed(await alerts(owner))).not.toContain(uyenId);
    const toConfirm = ofKind(await alerts(owner), 'CASH_TO_CONFIRM').find(
      (alert) => alert.user.id === uyenId,
    );
    expect(toConfirm?.differenceVnd).toBe(-5_000);
    expect(ofKind(await alerts(otherStaff), 'CASH_TO_CONFIRM')).toEqual([]);
  });

  it('tells the owner when no backup ran in 26 hours', async () => {
    const stale = async () => ofKind(await alerts(owner), 'BACKUP_STALE');
    expect(await stale()).toEqual([expect.objectContaining({ lastAt: null })]);
    const recent = await prisma.backupRun.create({
      data: {
        label: 'nightly',
        objectKey: 'db/test.dump',
        bytes: 1_024n,
        finishedAt: new Date(Date.now() - 25 * HOUR_MS),
      },
    });
    expect(await stale()).toEqual([]);
    await prisma.backupRun.update({
      where: { id: recent.id },
      data: { finishedAt: new Date(Date.now() - 27 * HOUR_MS) },
    });
    expect(await stale()).toHaveLength(1);
    expect(ofKind(await alerts(staff), 'BACKUP_STALE')).toEqual([]);
  });
});
