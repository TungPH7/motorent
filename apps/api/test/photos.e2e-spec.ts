import type { NestExpressApplication } from '@nestjs/platform-express';
import type { CalendarResponse } from '@motorent/contracts/calendar';
import type { Contract } from '@motorent/contracts/contracts';
import {
  REQUIRED_CONTRACT_PHOTO_KINDS,
  type Photo,
  type PhotoListResponse,
  type PhotoView,
} from '@motorent/contracts/photos';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../src/database/prisma.service';
import { createTestApp, csrf, loginAgent } from './support/http';
import { jpegBytes, PNG_BYTES } from './support/jpeg';
import { s3Env, startS3Mock, type S3Mock } from './support/s3mock';
import { seedFleet, type SeededFleet } from './support/seed-fleet';
import { seedUser } from './support/seed-user';

type Agent = Awaited<ReturnType<typeof loginAgent>>;
type Problem = { code: string; errors?: { field?: string }[] };

const HOUR_MS = 3_600_000;

describe('Photos (e2e, S3Mock)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let s3: S3Mock;
  let owner: Agent;
  let staff: Agent;
  let fleet: SeededFleet;
  let contractId: string;
  let driverId: string;

  const upload = (
    agent: Agent,
    fields: { kind: string; ownerId: string; clientId?: string; takenAt?: string },
    file: Buffer = jpegBytes(),
  ) =>
    agent
      .post('/api/v1/photos')
      .set(csrf)
      .field('clientId', fields.clientId ?? randomUUID())
      .field('kind', fields.kind)
      .field('ownerId', fields.ownerId)
      .field('takenAt', fields.takenAt ?? '')
      .attach('file', file, { filename: 'photo.jpg', contentType: 'image/jpeg' });
  const contract = async () =>
    (await staff.get(`/api/v1/contracts/${contractId}`).expect(200)).body as Contract;

  beforeAll(async () => {
    s3 = await startS3Mock();
    Object.assign(process.env, s3Env(s3.endpoint));
    app = await createTestApp();
    prisma = app.get(PrismaService);
    await seedUser(prisma, { username: 'chu', password: 'owner-password-1', role: 'OWNER' });
    await seedUser(prisma, { username: 'hoa', password: 'staff-password-1', role: 'STAFF' });
    owner = await loginAgent(app, 'chu', 'owner-password-1');
    staff = await loginAgent(app, 'hoa', 'staff-password-1');
    fleet = await seedFleet(prisma, ['43B1-300.01']);
    await prisma.customer.update({
      where: { id: fleet.customerId },
      data: { documentType: 'PASSPORT', documentNumber: 'B1234567', documentKey: 'B1234567' },
    });
    driverId = (
      await prisma.driver.create({
        data: { customerId: fleet.customerId, fullName: 'Jane Smith', licenseClass: 'NONE' },
      })
    ).id;
    const pickupAt = new Date(Date.now() + 24 * HOUR_MS);
    const created = await staff
      .post('/api/v1/contracts')
      .set(csrf)
      .send({
        requestId: randomUUID(),
        holdId: null,
        paperNumber: 'P-0001',
        customerId: fleet.customerId,
        driverIds: [driverId],
        vehicleId: fleet.vehicleIds[0],
        pickupAt: pickupAt.toISOString(),
        returnAt: new Date(pickupAt.getTime() + 24 * HOUR_MS).toISOString(),
        delivery: null,
        paperRentVnd: 150_000,
        paperDeliveryFeeVnd: 0,
        adjustmentReason: '',
        deposit: { amountVnd: 0, method: 'CASH' },
        payment: { rentVnd: 150_000, method: 'CASH', foreignCash: null },
        itemsGiven: { helmets: 1, raincoats: 0, registrationCopy: false },
        pickupOdometerKm: 200,
        fuelPercent: 100,
        unlicensedAcknowledged: true,
        note: '',
        acknowledgeConflicts: false,
      })
      .expect(201);
    contractId = (created.body as Contract).id;
  }, 120_000);

  afterAll(async () => {
    await app.close();
    await s3.stop();
  });

  it('keeps a contract photo once, however often the phone sends it', async () => {
    const clientId = randomUUID();
    const first = await upload(staff, { kind: 'ODOMETER', ownerId: contractId, clientId }).expect(
      201,
    );
    const photo = first.body as Photo;
    expect(photo).toMatchObject({
      kind: 'ODOMETER',
      ownerType: 'CONTRACT',
      ownerId: contractId,
      takenAt: null,
    });
    expect((await contract()).missingPhotoKinds).not.toContain('ODOMETER');
    expect(
      await prisma.auditLog.count({ where: { action: 'PHOTO_UPLOADED', entityId: photo.id } }),
    ).toBe(1);

    const again = await upload(staff, { kind: 'ODOMETER', ownerId: contractId, clientId }).expect(
      200,
    );
    expect((again.body as Photo).id).toBe(photo.id);
    expect(await prisma.photo.count({ where: { clientId } })).toBe(1);
  });

  it('takes only JPEG photos under the size limit', async () => {
    const notJpeg = await upload(
      staff,
      { kind: 'VEHICLE_FRONT', ownerId: contractId },
      PNG_BYTES,
    ).expect(422);
    expect((JSON.parse(notJpeg.text) as Problem).code).toBe('PHOTO_INVALID');
    expect((JSON.parse(notJpeg.text) as Problem).errors?.[0]?.field).toBe('file');
    const huge = await upload(
      staff,
      { kind: 'VEHICLE_FRONT', ownerId: contractId },
      jpegBytes(6 * 1024 * 1024),
    ).expect(413);
    expect((JSON.parse(huge.text) as Problem).code).toBe('PHOTO_TOO_LARGE');
  });

  it('keeps a licence with its rider, and the capture time from the phone', async () => {
    const photo = (
      await upload(staff, {
        kind: 'DRIVER_LICENSE',
        ownerId: driverId,
        takenAt: '2026-12-20T02:15:00.000Z',
      }).expect(201)
    ).body as Photo;
    expect(photo).toMatchObject({
      ownerType: 'DRIVER',
      ownerId: driverId,
      takenAt: '2026-12-20T02:15:00.000Z',
    });
    await upload(staff, { kind: 'DRIVER_LICENSE', ownerId: 'cnosuchdriver' }).expect(404);
  });

  it('opens a private photo by a short signed link, and logs who looked', async () => {
    const photo = (await upload(staff, { kind: 'CONTRACT_PAGE', ownerId: contractId }).expect(201))
      .body as Photo;
    const view = (await staff.post(`/api/v1/photos/${photo.id}/view`).set(csrf).expect(200))
      .body as PhotoView;
    expect(view.expiresAt).not.toBeNull();
    const image = await fetch(view.url);
    expect(image.status).toBe(200);
    expect(Buffer.from(await image.arrayBuffer())).toEqual(jpegBytes());
    const viewed = await prisma.auditLog.findFirst({
      where: { action: 'PHOTO_VIEWED', entityId: photo.id },
    });
    expect(viewed?.actorId).toBeDefined();
    const staffUser = await prisma.user.findUniqueOrThrow({ where: { username: 'hoa' } });
    expect(viewed?.actorId).toBe(staffUser.id);
  });

  it('lets only the owner add and hide model photos, at their public address', async () => {
    await upload(staff, { kind: 'BIKE_MODEL', ownerId: fleet.bikeModelId }).expect(403);
    const photo = (
      await upload(owner, { kind: 'BIKE_MODEL', ownerId: fleet.bikeModelId }).expect(201)
    ).body as Photo;
    const view = (await owner.post(`/api/v1/photos/${photo.id}/view`).set(csrf).expect(200))
      .body as PhotoView;
    expect(view.url).toContain(`bike-models/${fleet.bikeModelId}/`);
    expect(view.expiresAt).toBeNull();
    expect((await fetch(view.url)).status).toBe(200);

    await staff.post(`/api/v1/photos/${photo.id}/hide`).set(csrf).expect(403);
    await owner.post(`/api/v1/photos/${photo.id}/hide`).set(csrf).expect(200);
    const listed = (
      await owner
        .get('/api/v1/photos')
        .query({ ownerType: 'BIKE_MODEL', ownerId: fleet.bikeModelId })
        .expect(200)
    ).body as PhotoListResponse;
    expect(listed.data).toMatchObject([{ id: photo.id, hidden: true }]);
    const contractPhoto = (
      await upload(staff, { kind: 'VEHICLE_LEFT', ownerId: contractId }).expect(201)
    ).body as Photo;
    await owner.post(`/api/v1/photos/${contractPhoto.id}/hide`).set(csrf).expect(422);
  });

  it('completes the contract once every required photo is in, on the calendar too', async () => {
    for (const kind of REQUIRED_CONTRACT_PHOTO_KINDS) {
      await upload(staff, { kind, ownerId: contractId }).expect((res) => {
        expect([200, 201]).toContain(res.status);
      });
    }
    expect((await contract()).missingPhotoKinds).toEqual([]);
    const now = Date.now();
    const calendar = (
      await staff
        .get('/api/v1/calendar')
        .query({
          from: new Date(now).toISOString(),
          to: new Date(now + 72 * HOUR_MS).toISOString(),
        })
        .expect(200)
    ).body as CalendarResponse;
    expect(calendar.entries).toContainEqual(
      expect.objectContaining({ kind: 'CONTRACT', missingPhotos: false }),
    );
    const listed = (
      await staff
        .get('/api/v1/photos')
        .query({ ownerType: 'CONTRACT', ownerId: contractId })
        .expect(200)
    ).body as PhotoListResponse;
    expect(listed.data.length).toBeGreaterThanOrEqual(REQUIRED_CONTRACT_PHOTO_KINDS.length);
  });
});
