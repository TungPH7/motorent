import type { NestExpressApplication } from '@nestjs/platform-express';
import type { CalendarResponse } from '@motorent/contracts/calendar';
import type { Hold, HoldCheckResponse, HoldListResponse } from '@motorent/contracts/holds';
import { PrismaService } from '../src/database/prisma.service';
import { createTestApp, csrf, loginAgent } from './support/http';
import { seedFleet, type SeededFleet } from './support/seed-fleet';
import { seedUser } from './support/seed-user';

type Agent = Awaited<ReturnType<typeof loginAgent>>;
type Problem = { code: string; errors?: { field?: string }[] };

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;
/** Da Nang is UTC+7 all year (no daylight saving). */
const SHOP_OFFSET_MS = 7 * HOUR_MS;

/**
 * 09:00 in Da Nang, 30 days after the run, plus `days`. Dates follow the run day: a fixed 20/12
 * would become "overdue" once that day has passed.
 */
function shopNineAm(days: number): Date {
  const shopMidnight = Math.floor((Date.now() + SHOP_OFFSET_MS) / DAY_MS) * DAY_MS - SHOP_OFFSET_MS;
  return new Date(shopMidnight + (30 + days) * DAY_MS + 9 * HOUR_MS);
}

const iso = (date: Date) => date.toISOString();

describe('Holds (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let owner: Agent;
  let staff: Agent;
  let fleet: SeededFleet;
  let firstHold: Hold;
  let secondHold: Hold;

  const holdOf = (vehicleId: string, fromDay: number, toDay: number) => ({
    vehicleId,
    customerId: fleet.customerId,
    pickupAt: iso(shopNineAm(fromDay)),
    returnAt: iso(shopNineAm(toDay)),
    delivery: null,
    note: '',
    acknowledgeConflicts: false,
  });
  const check = async (vehicleId: string, fromDay: number, toDay: number, holdId?: string) =>
    (
      (
        await staff
          .post('/api/v1/holds/check')
          .set(csrf)
          .send({
            vehicleId,
            pickupAt: iso(shopNineAm(fromDay)),
            returnAt: iso(shopNineAm(toDay)),
            holdId: holdId ?? null,
          })
          .expect(200)
      ).body as HoldCheckResponse
    ).conflicts;
  const problem = (text: string) => JSON.parse(text) as Problem;
  const auditRow = (action: string, entityId: string) =>
    prisma.auditLog.findFirst({ where: { action, entityId }, orderBy: { createdAt: 'desc' } });

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    await seedUser(prisma, { username: 'chu', password: 'owner-password-1', role: 'OWNER' });
    await seedUser(prisma, {
      username: 'hoa',
      password: 'staff-password-1',
      role: 'STAFF',
      displayName: 'Hoa',
    });
    owner = await loginAgent(app, 'chu', 'owner-password-1');
    staff = await loginAgent(app, 'hoa', 'staff-password-1');
    fleet = await seedFleet(prisma, ['43B1-234.56', '43B1-777.77', '43B1-999.99']);
  });

  afterAll(async () => {
    await app.close();
  });

  it('lets staff hold a bike for three days, and logs it', async () => {
    const vehicleId = fleet.vehicleIds[0] ?? '';
    const res = await staff
      .post('/api/v1/holds')
      .set(csrf)
      .send(holdOf(vehicleId, 0, 3))
      .expect(201);
    firstHold = res.body as Hold;
    expect(firstHold).toMatchObject({
      status: 'HELD',
      overdue: false,
      vehicle: { id: vehicleId, plate: '43B1-234.56', bikeModelName: 'Honda Lead' },
      customer: { fullName: 'Jane Smith' },
      createdBy: { displayName: 'Hoa' },
      delivery: null,
      cancelReason: null,
    });
    expect(await auditRow('HOLD_CREATED', firstHold.id)).toMatchObject({ entityType: 'Hold' });
  });

  it('warns of a clash, but not of a pick-up at the hour of the last return', async () => {
    const vehicleId = fleet.vehicleIds[0] ?? '';
    expect(await check(vehicleId, 3, 4)).toEqual([]);
    expect(await check(vehicleId, 2, 4)).toEqual([
      {
        kind: 'HOLD',
        holdId: firstHold.id,
        customerName: 'Jane Smith',
        pickupAt: firstHold.pickupAt,
        returnAt: firstHold.returnAt,
      },
    ]);
    expect(await check(fleet.vehicleIds[1] ?? '', 2, 4)).toEqual([]);
  });

  it('saves a clashing hold only once staff confirm it', async () => {
    const body = holdOf(fleet.vehicleIds[0] ?? '', 2, 4);
    const refused = await staff.post('/api/v1/holds').set(csrf).send(body).expect(409);
    expect(problem(refused.text).code).toBe('SCHEDULE_CONFLICT');
    const res = await staff
      .post('/api/v1/holds')
      .set(csrf)
      .send({ ...body, acknowledgeConflicts: true })
      .expect(201);
    secondHold = res.body as Hold;
  });

  it('does not warn a hold of itself when it is edited, and logs before and after', async () => {
    const res = await staff
      .patch(`/api/v1/holds/${firstHold.id}`)
      .set(csrf)
      .send({ ...holdOf(fleet.vehicleIds[0] ?? '', 0, 2), note: 'Khách nhắn WhatsApp' })
      .expect(200);
    expect((res.body as Hold).note).toBe('Khách nhắn WhatsApp');
    const row = await auditRow('HOLD_UPDATED', firstHold.id);
    expect(row?.before).toMatchObject({ note: '' });
    expect(row?.after).toMatchObject({ note: 'Khách nhắn WhatsApp' });
  });

  it('cancels a hold with a reason; a cancelled hold clashes with nothing and stays closed', async () => {
    const res = await staff
      .post(`/api/v1/holds/${secondHold.id}/cancel`)
      .set(csrf)
      .send({ reason: 'Khách đổi ngày' })
      .expect(200);
    expect(res.body as Hold).toMatchObject({ status: 'CANCELLED', cancelReason: 'Khách đổi ngày' });
    expect(await auditRow('HOLD_CANCELLED', secondHold.id)).toMatchObject({ entityType: 'Hold' });
    expect(await check(fleet.vehicleIds[0] ?? '', 2, 4)).toEqual([]);

    const edit = await staff
      .patch(`/api/v1/holds/${secondHold.id}`)
      .set(csrf)
      .send(holdOf(fleet.vehicleIds[0] ?? '', 2, 4))
      .expect(409);
    expect(problem(edit.text).code).toBe('HOLD_CLOSED');
    const again = await staff
      .post(`/api/v1/holds/${secondHold.id}/cancel`)
      .set(csrf)
      .send({ reason: '' })
      .expect(409);
    expect(problem(again.text).code).toBe('HOLD_CLOSED');
  });

  it('warns that a bike in maintenance may not be ready', async () => {
    const vehicleId = fleet.vehicleIds[1] ?? '';
    await staff
      .patch(`/api/v1/vehicles/${vehicleId}/technical-status`)
      .set(csrf)
      .send({ technicalStatus: 'IN_MAINTENANCE' })
      .expect(200);
    expect(await check(vehicleId, 10, 11)).toEqual([{ kind: 'MAINTENANCE' }]);
  });

  it('marks a hold whose pick-up has passed, and leaves it held', async () => {
    const vehicleId = fleet.vehicleIds[2] ?? '';
    const pickupAt = new Date(Date.now() - 2 * HOUR_MS);
    const late = (
      await staff
        .post('/api/v1/holds')
        .set(csrf)
        .send({
          ...holdOf(vehicleId, 0, 1),
          pickupAt: iso(pickupAt),
          returnAt: iso(new Date(pickupAt.getTime() + DAY_MS)),
        })
        .expect(201)
    ).body as Hold;
    expect(late).toMatchObject({ status: 'HELD', overdue: true });

    const list = (await staff.get('/api/v1/holds').expect(200)).body as HoldListResponse;
    expect(list.data.map((hold) => [hold.id, hold.overdue])).toEqual([
      [late.id, true],
      [firstHold.id, false],
    ]);
    const calendar = (
      await staff
        .get('/api/v1/calendar')
        .query({ from: iso(pickupAt), to: iso(new Date(pickupAt.getTime() + DAY_MS)) })
        .expect(200)
    ).body as CalendarResponse;
    expect(calendar.entries).toEqual([expect.objectContaining({ holdId: late.id, overdue: true })]);
  });

  it('shows the week on the calendar: every bike in use and the holds still held', async () => {
    const from = new Date(shopNineAm(0).getTime() - 9 * HOUR_MS);
    const calendar = (
      await staff
        .get('/api/v1/calendar')
        .query({ from: iso(from), to: iso(new Date(from.getTime() + 7 * DAY_MS)) })
        .expect(200)
    ).body as CalendarResponse;
    expect(calendar.vehicles.map((vehicle) => vehicle.plate)).toEqual([
      '43B1-234.56',
      '43B1-777.77',
      '43B1-999.99',
    ]);
    expect(calendar.vehicles[1]).toMatchObject({ technicalStatus: 'IN_MAINTENANCE' });
    expect(calendar.entries).toEqual([
      {
        kind: 'HOLD',
        holdId: firstHold.id,
        vehicleId: fleet.vehicleIds[0],
        customerName: 'Jane Smith',
        pickupAt: firstHold.pickupAt,
        returnAt: iso(shopNineAm(2)),
        overdue: false,
      },
    ]);

    const tooLong = await staff
      .get('/api/v1/calendar')
      .query({ from: iso(from), to: iso(new Date(from.getTime() + 63 * DAY_MS)) })
      .expect(400);
    expect(problem(tooLong.text)).toMatchObject({
      code: 'VALIDATION_FAILED',
      errors: [{ field: 'to' }],
    });
  });

  it('lists cancelled holds on their own, and the holds of one customer', async () => {
    const cancelled = (await staff.get('/api/v1/holds').query({ status: 'CANCELLED' }).expect(200))
      .body as HoldListResponse;
    expect(cancelled.data.map((hold) => hold.id)).toEqual([secondHold.id]);
    const other = await prisma.customer.create({
      data: { fullName: 'Tom Baker', phone: '+61 412 345 678', phoneKey: '61412345678' },
    });
    const ofOther = (await staff.get('/api/v1/holds').query({ customerId: other.id }).expect(200))
      .body as HoldListResponse;
    expect(ofOther.data).toEqual([]);
  });

  it('refuses to hold a bike that is no longer in use, on the vehicle field', async () => {
    const vehicleId = fleet.vehicleIds[2] ?? '';
    await prisma.vehicle.update({ where: { id: vehicleId }, data: { isActive: false } });
    const res = await owner
      .post('/api/v1/holds')
      .set(csrf)
      .send(holdOf(vehicleId, 20, 21))
      .expect(422);
    expect(problem(res.text)).toMatchObject({
      code: 'REFERENCE_INACTIVE',
      errors: [{ field: 'vehicleId' }],
    });
  });

  it('answers 404 for a hold, a vehicle or a customer that does not exist', async () => {
    const missing = 'cmissing0000000000000000';
    await staff.get(`/api/v1/holds/${missing}`).expect(404);
    await staff
      .post('/api/v1/holds')
      .set(csrf)
      .send(holdOf(missing, 20, 21))
      .expect(404);
    await staff
      .post('/api/v1/holds')
      .set(csrf)
      .send({ ...holdOf(fleet.vehicleIds[0] ?? '', 20, 21), customerId: missing })
      .expect(404);
  });
});
