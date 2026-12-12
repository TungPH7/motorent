import { randomUUID } from 'node:crypto';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { Contract } from '@motorent/contracts/contracts';
import type { Hold } from '@motorent/contracts/holds';
import type { TodayResponse } from '@motorent/contracts/today';
import { PrismaService } from '../src/database/prisma.service';
import { createTestApp, csrf, loginAgent } from './support/http';
import { seedFleet, type SeededFleet } from './support/seed-fleet';
import { seedUser } from './support/seed-user';

type Agent = Awaited<ReturnType<typeof loginAgent>>;

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;
const iso = (date: Date) => date.toISOString();
/** Whole minutes from now: `hours` ahead (negative: ago). */
const fromNow = (hours: number) =>
  new Date(Math.floor((Date.now() + hours * HOUR_MS) / 60_000) * 60_000);

describe('Today (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let staff: Agent;
  let owner: Agent;
  let fleet: SeededFleet;
  let rider: string;
  let paperSeq = 0;

  const vehicle = (index: number) => fleet.vehicleIds[index] ?? '';
  const today = async (agent: Agent) =>
    (await agent.get('/api/v1/today').expect(200)).body as TodayResponse;

  /** A hold made for next week, then moved to `pickupHours` from now (holds cannot start in the past). */
  async function holdAt(vehicleId: string, pickupHours: number): Promise<Hold> {
    const hold = (
      await staff
        .post('/api/v1/holds')
        .set(csrf)
        .send({
          vehicleId,
          customerId: fleet.customerId,
          pickupAt: iso(new Date(Date.now() + 10 * DAY_MS)),
          returnAt: iso(new Date(Date.now() + 12 * DAY_MS)),
          delivery: null,
          note: '',
          acknowledgeConflicts: true,
        })
        .expect(201)
    ).body as Hold;
    await prisma.hold.update({
      where: { id: hold.id },
      data: {
        pickupAt: fromNow(pickupHours),
        returnAt: new Date(fromNow(pickupHours).getTime() + DAY_MS),
      },
    });
    return hold;
  }

  /** A rental picked up three days ago, due back `returnHours` from now. */
  async function rentalDue(vehicleId: string, returnHours: number): Promise<Contract> {
    const pickupAt = fromNow(-72);
    const returnAt = fromNow(returnHours);
    return (
      await staff
        .post('/api/v1/contracts')
        .set(csrf)
        .send({
          requestId: randomUUID(),
          holdId: null,
          paperNumber: `D-${(paperSeq += 1).toString().padStart(4, '0')}`,
          customerId: fleet.customerId,
          driverIds: [rider],
          vehicleId,
          pickupAt: iso(pickupAt),
          returnAt: iso(returnAt),
          delivery: null,
          paperRentVnd: 600_000,
          paperDeliveryFeeVnd: 0,
          adjustmentReason: 'Giá thỏa thuận',
          deposit: { amountVnd: 2_000_000, method: 'CASH' },
          payment: { rentVnd: 600_000, method: 'CASH', foreignCash: null },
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

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    await seedUser(prisma, { username: 'chu', password: 'owner-password-1', role: 'OWNER' });
    await seedUser(prisma, { username: 'ngoc', password: 'staff-password-1', role: 'STAFF' });
    owner = await loginAgent(app, 'chu', 'owner-password-1');
    staff = await loginAgent(app, 'ngoc', 'staff-password-1');
    fleet = await seedFleet(prisma, [
      '43D1-100.01',
      '43D1-100.02',
      '43D1-100.03',
      '43D1-100.04',
      '43D1-100.05',
      '43D1-100.06',
      '43D1-100.07',
      '43D1-100.08',
    ]);
    await prisma.customer.update({
      where: { id: fleet.customerId },
      data: { documentType: 'PASSPORT', documentNumber: 'D7654321', documentKey: 'D7654321' },
    });
    rider = (
      await prisma.driver.create({
        data: {
          customerId: fleet.customerId,
          fullName: 'Mia Jones',
          licenseClass: 'A',
          licenseNumber: '790123400001',
          licenseIssuedOn: new Date('2019-04-02T00:00:00.000Z'),
        },
      })
    ).id;
  });

  afterAll(async () => {
    await app.close();
  });

  it('lists pick-ups and returns up to the end of tomorrow, late ones included', async () => {
    const late = await holdAt(vehicle(0), -1);
    const soon = await holdAt(vehicle(1), 1);
    const later = await holdAt(vehicle(2), 72);
    const lateSinceYesterday = await rentalDue(vehicle(3), -26);
    const lateNow = await rentalDue(vehicle(4), -1);
    const dueSoon = await rentalDue(vehicle(5), 1);
    const dueLater = await rentalDue(vehicle(6), 72);
    const returned = await rentalDue(vehicle(7), 1);
    await prisma.contract.update({ where: { id: returned.id }, data: { status: 'RETURNED' } });

    const view = await today(staff);
    const holdIds = view.pickups.map((hold) => hold.id);
    expect(holdIds).toEqual(expect.arrayContaining([late.id, soon.id]));
    expect(holdIds).not.toContain(later.id);
    const contractIds = view.returns.map((contract) => contract.id);
    expect(contractIds).toEqual(
      expect.arrayContaining([lateSinceYesterday.id, lateNow.id, dueSoon.id]),
    );
    expect(contractIds).not.toContain(dueLater.id);
    expect(contractIds).not.toContain(returned.id);
    expect(contractIds.indexOf(lateSinceYesterday.id)).toBeLessThan(
      contractIds.indexOf(dueSoon.id),
    );
  });

  it('tells the owner how many rentals have a rider short of the licence, and staff nothing', async () => {
    const contract = await rentalDue(vehicle(5), 200);
    await prisma.contract.update({ where: { id: contract.id }, data: { unlicensedDriver: true } });
    const view = await today(owner);
    expect(view.rentals?.unlicensed).toBeGreaterThanOrEqual(1);
    expect(view.rentals?.active).toBeGreaterThanOrEqual(view.rentals?.unlicensed ?? 0);
    expect((await today(staff)).rentals).toBeNull();
  });
});
