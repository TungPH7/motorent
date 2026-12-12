import type { NestExpressApplication } from '@nestjs/platform-express';
import type { DeliveryEstimate } from '@motorent/contracts/delivery-estimate';
import type { Hold } from '@motorent/contracts/holds';
import { PrismaService } from '../src/database/prisma.service';
import {
  AddressNotFoundError,
  DistanceService,
  UnconfiguredDistanceService,
} from '../src/modules/delivery/distance.service';
import { createTestApp, csrf, loginAgent } from './support/http';
import { seedFleet, type SeededFleet } from './support/seed-fleet';
import { seedUser } from './support/seed-user';

type Agent = Awaited<ReturnType<typeof loginAgent>>;
type Problem = { code: string; errors?: { field?: string }[] };

const HOTEL = '12 Võ Nguyên Giáp, Sơn Trà, Đà Nẵng';
const DAY_MS = 86_400_000;

/** Answers with `answer`: a distance, or the error to throw. Never calls Google. */
class FakeDistanceService extends DistanceService {
  answer: number | Error = 3_400;
  asked: [string, string][] = [];

  roadDistanceMeters(origin: string, destination: string): Promise<number> {
    this.asked.push([origin, destination]);
    return this.answer instanceof Error
      ? Promise.reject(this.answer)
      : Promise.resolve(this.answer);
  }
}

const problem = (text: string) => JSON.parse(text) as Problem;

async function startApp(distance: DistanceService) {
  const app = await createTestApp(undefined, [{ provide: DistanceService, useValue: distance }]);
  const prisma = app.get(PrismaService);
  await seedUser(prisma, { username: 'hoa', password: 'staff-password-1', role: 'STAFF' });
  const staff = await loginAgent(app, 'hoa', 'staff-password-1');
  const fleet = await seedFleet(prisma, ['43B1-234.56', '43B1-777.77']);
  return { app, prisma, staff, fleet };
}

describe('Delivery distance (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let staff: Agent;
  let fleet: SeededFleet;
  const distance = new FakeDistanceService();
  let estimate: DeliveryEstimate;

  /** A hold a month ahead on vehicle `index`, so holds of the tests never clash. */
  const holdWith = (index: number, delivery: unknown) => {
    const pickupAt = Date.now() + (30 + index * 3) * DAY_MS;
    return {
      vehicleId: fleet.vehicleIds[index % 2] ?? '',
      customerId: fleet.customerId,
      pickupAt: new Date(pickupAt).toISOString(),
      returnAt: new Date(pickupAt + DAY_MS).toISOString(),
      delivery,
      note: '',
      acknowledgeConflicts: false,
    };
  };

  beforeAll(async () => {
    ({ app, prisma, staff, fleet } = await startApp(distance));
  });

  afterAll(async () => {
    await app.close();
  });

  it('measures the road from the location to the address and keeps the answer', async () => {
    const res = await staff
      .post('/api/v1/delivery/estimate')
      .set(csrf)
      .send({ locationId: fleet.locationId, address: ` ${HOTEL} ` })
      .expect(201);
    estimate = res.body as DeliveryEstimate;
    expect(estimate).toMatchObject({
      locationId: fleet.locationId,
      address: HOTEL,
      distanceMeters: 3_400,
    });
    expect(distance.asked).toEqual([['1 Bạch Đằng, Hải Châu, Đà Nẵng', HOTEL]]);
  });

  it('saves the service distance with a hold that cites it', async () => {
    const hold = (
      await staff
        .post('/api/v1/holds')
        .set(csrf)
        .send(holdWith(0, { address: HOTEL, distanceMeters: 3_400, estimateId: estimate.id }))
        .expect(201)
    ).body as Hold;
    expect(hold.delivery).toEqual({
      address: HOTEL,
      distanceMeters: 3_400,
      routedDistanceMeters: 3_400,
      estimateId: estimate.id,
    });
  });

  it('keeps both distances when staff type over the service, and logs both', async () => {
    const hold = (
      await staff
        .post('/api/v1/holds')
        .set(csrf)
        .send(holdWith(1, { address: HOTEL, distanceMeters: 5_000, estimateId: estimate.id }))
        .expect(201)
    ).body as Hold;
    expect(hold.delivery).toEqual({
      address: HOTEL,
      distanceMeters: 5_000,
      routedDistanceMeters: 3_400,
      estimateId: estimate.id,
    });
    const row = await prisma.auditLog.findFirst({
      where: { action: 'HOLD_CREATED', entityId: hold.id },
    });
    expect(row?.after).toMatchObject({
      delivery: { distanceMeters: 5_000, routedDistanceMeters: 3_400 },
    });
  });

  it('keeps the service distance when a hold citing it is edited', async () => {
    const body = holdWith(3, { address: HOTEL, distanceMeters: 3_400, estimateId: estimate.id });
    const hold = (await staff.post('/api/v1/holds').set(csrf).send(body).expect(201)).body as Hold;
    expect(hold.delivery?.estimateId).toBe(estimate.id);
    const edited = (
      await staff
        .patch(`/api/v1/holds/${hold.id}`)
        .set(csrf)
        .send({ ...body, note: 'Giao trước 9 giờ' })
        .expect(200)
    ).body as Hold;
    expect(edited.delivery).toEqual({
      address: HOTEL,
      distanceMeters: 3_400,
      routedDistanceMeters: 3_400,
      estimateId: estimate.id,
    });
  });

  it('refuses an estimate made for another address, on the estimate field', async () => {
    const res = await staff
      .post('/api/v1/holds')
      .set(csrf)
      .send(holdWith(2, { address: 'Hội An', distanceMeters: 3_400, estimateId: estimate.id }))
      .expect(400);
    expect(problem(res.text)).toMatchObject({
      code: 'VALIDATION_FAILED',
      errors: [{ field: 'delivery.estimateId' }],
    });
  });

  it('says so on the address when the service finds no road to it', async () => {
    distance.answer = new AddressNotFoundError();
    const res = await staff
      .post('/api/v1/delivery/estimate')
      .set(csrf)
      .send({ locationId: fleet.locationId, address: 'zzz' })
      .expect(422);
    expect(problem(res.text)).toMatchObject({
      code: 'ADDRESS_NOT_FOUND',
      errors: [{ field: 'address' }],
    });
  });

  it('refuses to measure from a location that is no longer in use', async () => {
    distance.answer = 3_400;
    await prisma.location.update({ where: { id: fleet.locationId }, data: { isActive: false } });
    const res = await staff
      .post('/api/v1/delivery/estimate')
      .set(csrf)
      .send({ locationId: fleet.locationId, address: HOTEL })
      .expect(422);
    expect(problem(res.text)).toMatchObject({
      code: 'REFERENCE_INACTIVE',
      errors: [{ field: 'locationId' }],
    });
  });
});

describe('Delivery distance without a Google key (e2e)', () => {
  let app: NestExpressApplication;
  let staff: Agent;
  let fleet: SeededFleet;

  beforeAll(async () => {
    ({ app, staff, fleet } = await startApp(new UnconfiguredDistanceService()));
  });

  afterAll(async () => {
    await app.close();
  });

  it('answers 503, and staff still hold the bike with the distance typed in', async () => {
    const res = await staff
      .post('/api/v1/delivery/estimate')
      .set(csrf)
      .send({ locationId: fleet.locationId, address: HOTEL })
      .expect(503);
    expect(problem(res.text).code).toBe('DISTANCE_UNAVAILABLE');

    const pickupAt = Date.now() + 30 * DAY_MS;
    const hold = (
      await staff
        .post('/api/v1/holds')
        .set(csrf)
        .send({
          vehicleId: fleet.vehicleIds[0],
          customerId: fleet.customerId,
          pickupAt: new Date(pickupAt).toISOString(),
          returnAt: new Date(pickupAt + DAY_MS).toISOString(),
          delivery: { address: HOTEL, distanceMeters: 3_400, estimateId: null },
          note: '',
          acknowledgeConflicts: false,
        })
        .expect(201)
    ).body as Hold;
    expect(hold.delivery).toEqual({
      address: HOTEL,
      distanceMeters: 3_400,
      routedDistanceMeters: null,
      estimateId: null,
    });
  });
});
