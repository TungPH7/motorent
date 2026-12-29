import type { NestExpressApplication } from '@nestjs/platform-express';
import type { BikeModel, FleetResponse, Vehicle } from '@motorent/contracts/fleet';
import { PrismaService } from '../src/database/prisma.service';
import { createTestApp, csrf, loginAgent } from './support/http';
import { seedUser } from './support/seed-user';

type Agent = Awaited<ReturnType<typeof loginAgent>>;
type Problem = { code: string; errors?: { field?: string }[] };

const lead = {
  name: 'Honda Lead',
  slug: 'honda-lead',
  type: 'SCOOTER',
  licenseClass: 'A1',
  engineCc: 125,
  motorWatts: null,
  topSpeedKmh: 90,
  storageLiters: 37,
  seatHeightMm: 760,
  weightKg: 113,
  rangeKm: null,
  dayVnd: 150_000,
  weekVnd: 900_000,
  monthVnd: 2_500_000,
  hourVnd: 30_000,
  depositVnd: 2_000_000,
  islandLandmark: null,
};

const evo = {
  ...lead,
  name: 'VinFast Evo',
  slug: 'vinfast-evo',
  type: 'ELECTRIC',
  licenseClass: 'NONE',
  engineCc: null,
  motorWatts: 1_500,
  rangeKm: 80,
};

const vehicleOf = (bikeModelId: string, locationId: string) => ({
  plate: '43B1-234.56',
  bikeModelId,
  locationId,
  color: 'WHITE',
  modelYear: null,
  purchasedOn: '2026-11-02',
  purchaseCondition: 'NEW',
  warrantyUntil: '2029-11-02',
  odometerKm: 120,
  technicalStatus: 'AVAILABLE',
});

/** A full update of a vehicle: everything but the technical status, which has its own switch. */
const vehicleEditOf = (bikeModelId: string, locationId: string, isActive: boolean) => {
  const edit: Record<string, unknown> = { ...vehicleOf(bikeModelId, locationId), isActive };
  delete edit.technicalStatus;
  return edit;
};

describe('Fleet (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let owner: Agent;
  let staff: Agent;
  let hoaId: string;
  let locationId: string;
  let leadId: string;
  let evoId: string;
  let vehicle: Vehicle;

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    await seedUser(prisma, { username: 'chu', password: 'owner-password-1', role: 'OWNER' });
    hoaId = (
      await seedUser(prisma, { username: 'hoa', password: 'staff-password-1', role: 'STAFF' })
    ).id;
    owner = await loginAgent(app, 'chu', 'owner-password-1');
    staff = await loginAgent(app, 'hoa', 'staff-password-1');
  });

  afterAll(async () => {
    await app.close();
  });

  const problem = (text: string) => JSON.parse(text) as Problem;
  const auditRow = (action: string, entityId: string) =>
    prisma.auditLog.findFirst({ where: { action, entityId }, orderBy: { createdAt: 'desc' } });

  it('lets the owner add a location, two models and a vehicle, all listed in GET /fleet', async () => {
    locationId = (
      (
        await owner
          .post('/api/v1/locations')
          .set(csrf)
          .send({ name: 'Cơ sở 1', address: '1 Bạch Đằng' })
          .expect(201)
      ).body as { id: string }
    ).id;
    const created = await owner.post('/api/v1/bike-models').set(csrf).send(lead).expect(201);
    expect(created.body).toMatchObject({ ...lead, isActive: true });
    leadId = (created.body as BikeModel).id;
    evoId = (
      (await owner.post('/api/v1/bike-models').set(csrf).send(evo).expect(201)).body as BikeModel
    ).id;

    const res = await owner
      .post('/api/v1/vehicles')
      .set(csrf)
      .send(vehicleOf(leadId, locationId))
      .expect(201);
    vehicle = res.body as Vehicle;
    expect(vehicle).toMatchObject({
      plate: '43B1-234.56',
      purchasedOn: '2026-11-02',
      warrantyUntil: '2029-11-02',
      technicalStatus: 'AVAILABLE',
      isActive: true,
    });

    const fleet = (await owner.get('/api/v1/fleet').expect(200)).body as FleetResponse;
    expect(fleet.bikeModels.map((m) => m.name)).toEqual(['Honda Lead', 'VinFast Evo']);
    expect(fleet.vehicles.map((v) => v.id)).toEqual([vehicle.id]);
    expect(await auditRow('BIKE_MODEL_CREATED', leadId)).toMatchObject({
      before: null,
      after: { name: 'Honda Lead', dayVnd: 150_000 },
    });
    expect(await auditRow('VEHICLE_CREATED', vehicle.id)).toMatchObject({
      after: { plate: '43B1-234.56' },
    });
  });

  it('refuses the same plate typed another way, on the plate field', async () => {
    const res = await owner
      .post('/api/v1/vehicles')
      .set(csrf)
      .send({ ...vehicleOf(leadId, locationId), plate: '43b1 234.56' })
      .expect(409);
    expect(problem(res.text)).toMatchObject({
      code: 'CONFLICT_PLATE_TAKEN',
      errors: [{ field: 'plate' }],
    });
  });

  it('records price changes of a model with before and after', async () => {
    await owner
      .patch(`/api/v1/bike-models/${leadId}`)
      .set(csrf)
      .send({ ...lead, dayVnd: 160_000, isActive: true })
      .expect(200);
    expect(await auditRow('BIKE_MODEL_UPDATED', leadId)).toMatchObject({
      before: { dayVnd: 150_000 },
      after: { dayVnd: 160_000 },
    });
  });

  it('keeps the colour and the model year of a vehicle, and refuses typed words and odd years', async () => {
    const post = (change: Record<string, unknown>) =>
      owner
        .post('/api/v1/vehicles')
        .set(csrf)
        .send({ ...vehicleOf(leadId, locationId), plate: '43B1-321.00', ...change });
    for (const [change, field, message] of [
      [{ color: 'Đỏ' }, 'color', undefined],
      [{ modelYear: 1989 }, 'modelYear', 'modelYearRange'],
    ] as const) {
      const refused = await post(change).expect(400);
      expect(problem(refused.text)).toMatchObject({
        errors: [message === undefined ? { field } : { field, message }],
      });
    }

    const created = (await post({ color: 'RED', modelYear: 2024 }).expect(201)).body as Vehicle;
    const read = async () =>
      ((await owner.get('/api/v1/fleet').expect(200)).body as FleetResponse).vehicles.find(
        (candidate) => candidate.id === created.id,
      );
    expect(await read()).toMatchObject({ color: 'RED', modelYear: 2024 });

    await owner
      .patch(`/api/v1/vehicles/${created.id}`)
      .set(csrf)
      .send({
        // Retired here, so this bike does not count in the tests about bikes in use.
        ...vehicleEditOf(leadId, locationId, false),
        plate: '43B1-321.00',
        color: 'GREY_BLUE',
        modelYear: null,
      })
      .expect(200);
    expect(await read()).toMatchObject({ color: 'GREY_BLUE', modelYear: null });
    expect(await auditRow('VEHICLE_UPDATED', created.id)).toMatchObject({
      before: { color: 'RED', modelYear: 2024 },
      after: { color: 'GREY_BLUE', modelYear: null },
    });
  });

  it('PATCH saves islandLandmark and null clears it', async () => {
    const patch = async (islandLandmark: string | null) =>
      (
        await owner
          .patch(`/api/v1/bike-models/${leadId}`)
          .set(csrf)
          .send({ ...lead, dayVnd: 160_000, isActive: true, islandLandmark })
          .expect(200)
      ).body as BikeModel;

    expect((await patch('MY_KHE_BEACH')).islandLandmark).toBe('MY_KHE_BEACH');
    expect(await auditRow('BIKE_MODEL_UPDATED', leadId)).toMatchObject({
      before: { islandLandmark: null },
      after: { islandLandmark: 'MY_KHE_BEACH' },
    });
    expect((await patch(null)).islandLandmark).toBeNull();
    const fleet = (await owner.get('/api/v1/fleet').expect(200)).body as FleetResponse;
    expect(fleet.bikeModels.find((model) => model.id === leadId)?.islandLandmark).toBeNull();
  });

  it('refuses a vehicle on a retired model', async () => {
    await owner
      .patch(`/api/v1/bike-models/${evoId}`)
      .set(csrf)
      .send({ ...evo, isActive: false })
      .expect(200);
    const res = await owner
      .post('/api/v1/vehicles')
      .set(csrf)
      .send({ ...vehicleOf(evoId, locationId), plate: '43B1-999.99' })
      .expect(422);
    expect(problem(res.text)).toMatchObject({
      code: 'REFERENCE_INACTIVE',
      errors: [{ field: 'bikeModelId' }],
    });
  });

  it('lets staff see the fleet and flag maintenance, and change nothing else', async () => {
    await staff.get('/api/v1/fleet').expect(200);
    const res = await staff
      .patch(`/api/v1/vehicles/${vehicle.id}/technical-status`)
      .set(csrf)
      .send({ technicalStatus: 'IN_MAINTENANCE' })
      .expect(200);
    expect(res.body).toMatchObject({ id: vehicle.id, technicalStatus: 'IN_MAINTENANCE' });
    expect(await auditRow('VEHICLE_STATUS_CHANGED', vehicle.id)).toMatchObject({
      actorId: hoaId,
      before: { technicalStatus: 'AVAILABLE' },
      after: { technicalStatus: 'IN_MAINTENANCE' },
    });
    for (const attempt of [
      await staff
        .post('/api/v1/vehicles')
        .set(csrf)
        .send({ ...vehicleOf(leadId, locationId), plate: '43B1-111.11' }),
      await staff
        .patch(`/api/v1/vehicles/${vehicle.id}`)
        .set(csrf)
        .send(vehicleEditOf(leadId, locationId, true)),
      await staff
        .patch(`/api/v1/bike-models/${leadId}`)
        .set(csrf)
        .send({ ...lead, dayVnd: 1_000, isActive: true }),
    ]) {
      expect(attempt.status).toBe(403);
      expect(problem(attempt.text).code).toBe('FORBIDDEN');
    }
    // The owner then saves the vehicle (new km) from a form opened before: the flag stays.
    const saved = await owner
      .patch(`/api/v1/vehicles/${vehicle.id}`)
      .set(csrf)
      .send({ ...vehicleEditOf(leadId, locationId, true), odometerKm: 1_300 })
      .expect(200);
    expect(saved.body).toMatchObject({ odometerKm: 1_300, technicalStatus: 'IN_MAINTENANCE' });
  });

  it('gives each model a unique slug', async () => {
    const taken = await owner
      .post('/api/v1/bike-models')
      .set(csrf)
      .send({ ...lead, name: 'Honda Lead đời mới' })
      .expect(409);
    expect(problem(taken.text)).toMatchObject({
      code: 'CONFLICT_SLUG_TAKEN',
      errors: [{ field: 'slug' }],
    });
    const renamed = await owner
      .patch(`/api/v1/bike-models/${evoId}`)
      .set(csrf)
      .send({ ...evo, slug: 'honda-lead', isActive: true })
      .expect(409);
    expect(problem(renamed.text).code).toBe('CONFLICT_SLUG_TAKEN');
    const badSlug = await owner
      .post('/api/v1/bike-models')
      .set(csrf)
      .send({ ...lead, name: 'Lead slug lạ', slug: 'Honda Lead' })
      .expect(400);
    expect(problem(badSlug.text)).toMatchObject({ errors: [{ field: 'slug' }] });
  });

  it('refuses a month price under the week price, on the monthVnd field', async () => {
    const res = await owner
      .post('/api/v1/bike-models')
      .set(csrf)
      .send({ ...lead, name: 'Lead giá lạ', slug: 'lead-gia-la', monthVnd: 800_000 })
      .expect(400);
    expect(problem(res.text)).toMatchObject({
      code: 'VALIDATION_FAILED',
      errors: [{ field: 'monthVnd' }],
    });
  });

  it('refuses to retire a model or a location with a vehicle in use, until the vehicle is retired', async () => {
    for (const res of [
      await owner
        .patch(`/api/v1/bike-models/${leadId}`)
        .set(csrf)
        .send({ ...lead, isActive: false }),
      await owner
        .patch(`/api/v1/locations/${locationId}`)
        .set(csrf)
        .send({ name: 'Cơ sở 1', address: '1 Bạch Đằng', isActive: false }),
    ]) {
      expect(res.status).toBe(409);
      expect(problem(res.text)).toMatchObject({ code: 'IN_USE', errors: [{ field: 'isActive' }] });
    }

    await owner
      .patch(`/api/v1/vehicles/${vehicle.id}`)
      .set(csrf)
      .send(vehicleEditOf(leadId, locationId, false))
      .expect(200);
    expect(await auditRow('VEHICLE_UPDATED', vehicle.id)).toMatchObject({
      before: { isActive: true },
      after: { isActive: false },
    });
    await owner
      .patch(`/api/v1/bike-models/${leadId}`)
      .set(csrf)
      .send({ ...lead, isActive: false })
      .expect(200);
  });

  it('still edits a retired vehicle of a retired model, but will not put it back in use', async () => {
    await owner
      .patch(`/api/v1/vehicles/${vehicle.id}`)
      .set(csrf)
      .send({ ...vehicleEditOf(leadId, locationId, false), odometerKm: 5_000 })
      .expect(200);
    const res = await owner
      .patch(`/api/v1/vehicles/${vehicle.id}`)
      .set(csrf)
      .send(vehicleEditOf(leadId, locationId, true))
      .expect(422);
    expect(problem(res.text)).toMatchObject({
      code: 'REFERENCE_INACTIVE',
      errors: [{ field: 'bikeModelId' }],
    });
  });

  it('answers 404 NOT_FOUND for an unknown vehicle or model, and for an unknown model id on a new vehicle', async () => {
    for (const res of [
      await owner
        .patch('/api/v1/vehicles/nope/technical-status')
        .set(csrf)
        .send({ technicalStatus: 'AVAILABLE' }),
      await owner
        .patch('/api/v1/bike-models/nope')
        .set(csrf)
        .send({ ...lead, isActive: true }),
      await owner
        .post('/api/v1/vehicles')
        .set(csrf)
        .send({ ...vehicleOf('nope', locationId), plate: '43B1-222.22' }),
    ]) {
      expect(res.status).toBe(404);
      expect(problem(res.text).code).toBe('NOT_FOUND');
    }
  });

  it("takes a retired bike's plate for a new bike, but not back while in use", async () => {
    const place = await prisma.location.create({
      data: { name: 'Cơ sở biển số', address: '2 Bạch Đằng, Hải Châu, Đà Nẵng' },
    });
    const model = await prisma.bikeModel.create({
      data: {
        name: 'Honda Vision',
        slug: 'honda-vision',
        type: 'SCOOTER',
        licenseClass: 'A1',
        engineCc: 110,
        dayVnd: 120_000,
        weekVnd: 700_000,
        monthVnd: 2_000_000,
        hourVnd: 25_000,
        depositVnd: 2_000_000,
      },
    });
    const plate = '43B1-555.55';
    const first = (
      await owner
        .post('/api/v1/vehicles')
        .set(csrf)
        .send({ ...vehicleOf(model.id, place.id), plate })
        .expect(201)
    ).body as Vehicle;
    await owner
      .patch(`/api/v1/vehicles/${first.id}`)
      .set(csrf)
      .send({ ...vehicleEditOf(model.id, place.id, false), plate })
      .expect(200);
    await owner
      .post('/api/v1/vehicles')
      .set(csrf)
      .send({ ...vehicleOf(model.id, place.id), plate: '43b1 555.55' })
      .expect(201);
    const back = await owner
      .patch(`/api/v1/vehicles/${first.id}`)
      .set(csrf)
      .send({ ...vehicleEditOf(model.id, place.id, true), plate })
      .expect(409);
    expect(problem(back.text).code).toBe('CONFLICT_PLATE_TAKEN');
  });
});
