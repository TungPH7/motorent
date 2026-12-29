import type { NestExpressApplication } from '@nestjs/platform-express';
import type { CalendarResponse } from '@motorent/contracts/calendar';
import type { Contract } from '@motorent/contracts/contracts';
import {
  REQUIRED_PHOTO_KINDS,
  type Photo,
  type PhotoListResponse,
  type PhotoView,
} from '@motorent/contracts/photos';
import type { PublicBikeModel } from '@motorent/contracts/public-site';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../src/database/prisma.service';
import { createTestApp, csrf, loginAgent } from './support/http';
import { jpegBytes, PNG_BYTES } from './support/jpeg';
import { pngBytes } from './support/png';
import { webpBytes } from './support/webp';
import { s3Env, startS3Mock, type S3Mock } from './support/s3mock';
import { seedFleet, type SeededFleet } from './support/seed-fleet';
import { seedUser } from './support/seed-user';

type Agent = Awaited<ReturnType<typeof loginAgent>>;
type Problem = { code: string; errors?: { field?: string }[] };

const HOUR_MS = 3_600_000;
/** The occasion the old tests' photos belong to, by kind. */
const OWNER_OF_KIND: Record<string, string> = {
  DRIVER_LICENSE: 'DRIVER',
  BIKE_MODEL: 'BIKE_MODEL',
};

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
    fields: {
      kind: string;
      ownerId: string;
      ownerType?: string;
      clientId?: string;
      takenAt?: string;
    },
    file: Buffer = jpegBytes(),
  ) =>
    agent
      .post('/api/v1/photos')
      .set(csrf)
      .field('clientId', fields.clientId ?? randomUUID())
      .field('ownerType', fields.ownerType ?? OWNER_OF_KIND[fields.kind] ?? 'CONTRACT')
      .field('kind', fields.kind)
      .field('ownerId', fields.ownerId)
      .field('takenAt', fields.takenAt ?? '')
      .attach('file', file, { filename: 'photo.jpg', contentType: 'image/jpeg' });
  const contract = async (id = contractId) =>
    (await staff.get(`/api/v1/contracts/${id}`).expect(200)).body as Contract;
  const listOf = async (ownerType: string, ownerId: string, agent: Agent = staff) =>
    (
      (await agent.get('/api/v1/photos').query({ ownerType, ownerId }).expect(200))
        .body as PhotoListResponse
    ).data;
  /** A one-day rental picked up two hours ago, on the fleet's bike `index`. */
  const rentNow = async (index: number) => {
    const pickupAt = new Date(Date.now() - 2 * HOUR_MS);
    return (
      await staff
        .post('/api/v1/contracts')
        .set(csrf)
        .send({
          requestId: randomUUID(),
          holdId: null,
          paperNumber: `P-010${index.toString()}`,
          customerId: fleet.customerId,
          driverIds: [driverId],
          vehicleId: fleet.vehicleIds[index],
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
        .expect(201)
    ).body as Contract;
  };

  beforeAll(async () => {
    s3 = await startS3Mock();
    Object.assign(process.env, s3Env(s3.endpoint));
    app = await createTestApp();
    prisma = app.get(PrismaService);
    await seedUser(prisma, { username: 'chu', password: 'owner-password-1', role: 'OWNER' });
    await seedUser(prisma, { username: 'hoa', password: 'staff-password-1', role: 'STAFF' });
    owner = await loginAgent(app, 'chu', 'owner-password-1');
    staff = await loginAgent(app, 'hoa', 'staff-password-1');
    fleet = await seedFleet(prisma, ['43B1-300.01', '43B1-300.02', '43B1-300.03', '43B1-300.04']);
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

  it('takes one WeChat QR from the owner into the public bucket; staff cannot', async () => {
    const qr = { kind: 'WECHAT_QR', ownerType: 'SHOP', ownerId: 'shop' };
    await upload(staff, qr).expect(403);
    await upload(owner, { ...qr, ownerId: 'elsewhere' }).expect(404);
    const first = (await upload(owner, qr).expect(201)).body as Photo;
    const second = (await upload(owner, qr).expect(201)).body as Photo;
    const view = (await owner.post(`/api/v1/photos/${second.id}/view`).set(csrf).expect(200))
      .body as PhotoView;
    expect(view.expiresAt).toBeNull();
    expect((await fetch(view.url)).status).toBe(200);
    // A new code replaces the old one: only the latest is listed.
    const listed = (
      await staff.get('/api/v1/photos').query({ ownerType: 'SHOP', ownerId: 'shop' }).expect(200)
    ).body as PhotoListResponse;
    expect(listed.data.map((photo) => photo.id)).toEqual([second.id]);
    expect(first.id).not.toBe(second.id);
  });

  const liveIds = async (ownerType: string, ownerId: string) =>
    (await listOf(ownerType, ownerId)).filter((photo) => !photo.hidden).map((photo) => photo.id);
  const saved = async (fields: { kind: string; ownerType: string; ownerId: string }) =>
    (await upload(owner, fields).expect(201)).body as Photo;

  it('a second HOME_HERO_WIDE hides the first', async () => {
    const wide = { kind: 'HOME_HERO_WIDE', ownerType: 'SHOP', ownerId: 'shop' };
    await upload(staff, wide).expect(403);
    const tall = await saved({ ...wide, kind: 'HOME_HERO_TALL' });
    const first = await saved(wide);
    const second = await saved(wide);
    const live = await liveIds('SHOP', 'shop');
    expect(live).toEqual(expect.arrayContaining([tall.id, second.id]));
    expect(live).not.toContain(first.id);
    expect(
      await prisma.auditLog.count({ where: { action: 'PHOTO_HIDDEN', entityId: first.id } }),
    ).toBe(1);
  });

  it("a second BIKE_ISLAND of the same model hides the first, another model's island stays", async () => {
    const lead = await prisma.bikeModel.findUniqueOrThrow({ where: { id: fleet.bikeModelId } });
    const newModel = (slug: string) =>
      prisma.bikeModel.create({
        data: {
          name: slug,
          slug,
          type: lead.type,
          licenseClass: lead.licenseClass,
          engineCc: lead.engineCc,
          motorWatts: lead.motorWatts,
          dayVnd: lead.dayVnd,
          weekVnd: lead.weekVnd,
          monthVnd: lead.monthVnd,
          hourVnd: lead.hourVnd,
          depositVnd: lead.depositVnd,
        },
      });
    const [own, other] = [await newModel('island-own'), await newModel('island-other')];
    const island = { kind: 'BIKE_ISLAND', ownerType: 'BIKE_MODEL', ownerId: own.id };
    const elsewhere = await saved({ ...island, ownerId: other.id });
    const first = await saved(island);
    const second = await saved(island);
    expect(await liveIds('BIKE_MODEL', own.id)).toEqual([second.id]);
    expect(first.id).not.toBe(second.id);
    expect(await liveIds('BIKE_MODEL', other.id)).toEqual([elsewhere.id]);
  });

  it('keeps a PNG or WebP island as it is, and still takes no PNG model photo', async () => {
    const model = await prisma.bikeModel.findUniqueOrThrow({ where: { id: fleet.bikeModelId } });
    const island = { kind: 'BIKE_ISLAND', ownerType: 'BIKE_MODEL', ownerId: model.id };
    const publicIsland = async () =>
      (
        (await owner.get(`/api/v1/public/bike-models/${model.slug}`).expect(200))
          .body as PublicBikeModel
      ).island;

    for (const [extension, contentType, bytes] of [
      ['png', 'image/png', pngBytes(4, 3)],
      ['webp', 'image/webp', webpBytes('VP8X', 4, 3)],
    ] as const) {
      await upload(owner, island, bytes).expect(201);
      const shown = await publicIsland();
      expect(shown).toMatchObject({ width: 4, height: 3 });
      expect(shown?.url.endsWith(`.${extension}`)).toBe(true);
      const stored = await fetch(shown?.url ?? '');
      expect(stored.headers.get('content-type')).toBe(contentType);
    }

    const refused = await upload(
      owner,
      { kind: 'BIKE_MODEL', ownerId: model.id },
      pngBytes(4, 3),
    ).expect(422);
    expect((JSON.parse(refused.text) as Problem).code).toBe('PHOTO_INVALID');
    // The model is shared: later tests list its photos.
    await prisma.photo.deleteMany({ where: { kind: 'BIKE_ISLAND', ownerId: model.id } });
  });

  it('the owner hides a hero image (200) and staff cannot (403)', async () => {
    const hero = await saved({ kind: 'HOME_HERO_TALL', ownerType: 'SHOP', ownerId: 'shop' });
    await staff.post(`/api/v1/photos/${hero.id}/hide`).set(csrf).expect(403);
    const hidden = (await owner.post(`/api/v1/photos/${hero.id}/hide`).set(csrf).expect(200))
      .body as Photo;
    expect(hidden.hidden).toBe(true);
    const qr = await saved({ kind: 'WECHAT_QR', ownerType: 'SHOP', ownerId: 'shop' });
    await owner.post(`/api/v1/photos/${qr.id}/hide`).set(csrf).expect(422);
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

  describe('depth maps', () => {
    let modelPhoto: Photo;
    const putDepth = (agent: Agent, id: string, file: Buffer) =>
      agent
        .put(`/api/v1/photos/${id}/depth`)
        .set(csrf)
        .attach('file', file, { filename: 'depth.png', contentType: 'image/png' });
    const readFile = (agent: Agent, id: string, query: { part?: string } = {}) =>
      agent
        .get(`/api/v1/photos/${id}/file`)
        .query(query)
        .buffer(true)
        .parse((res, done) => {
          const chunks: Buffer[] = [];
          res.on('data', (chunk: Buffer) => chunks.push(chunk));
          res.on('end', () => done(null, Buffer.concat(chunks)));
        });
    const codeOf = (res: { text: string }) => (JSON.parse(res.text) as Problem).code;

    beforeAll(async () => {
      modelPhoto = (
        await upload(owner, { kind: 'BIKE_MODEL', ownerId: fleet.bikeModelId }).expect(201)
      ).body as Photo;
      // The test JPEG is 1x1; the depth map is checked against a 4:3 photo.
      await prisma.photo.update({
        where: { id: modelPhoto.id },
        data: { width: 1600, height: 1200 },
      });
    });

    it('reads the JPEG of a model photo back, and no depth map before one is sent', async () => {
      expect(modelPhoto.depthUrl).toBeNull();
      const file = await readFile(owner, modelPhoto.id).expect(200);
      expect(file.headers['content-type']).toBe('image/jpeg');
      expect(file.headers['cache-control']).toBe('no-store');
      expect(file.body).toEqual(jpegBytes());
      await owner.get(`/api/v1/photos/${modelPhoto.id}/file?part=depth`).expect(404);
    });

    it('keeps a depth map at a new public address each time, and logs it', async () => {
      const map = pngBytes(1024, 768);
      const first = (await putDepth(owner, modelPhoto.id, map).expect(200)).body as Photo;
      expect(first.depthUrl).toMatch(/\.depth-[\w-]+\.png$/);
      const file = await readFile(owner, modelPhoto.id, { part: 'depth' }).expect(200);
      expect(file.headers['content-type']).toBe('image/png');
      expect(file.body).toEqual(map);
      expect((await fetch(first.depthUrl ?? '')).status).toBe(200);
      expect(
        await prisma.auditLog.count({
          where: { action: 'PHOTO_DEPTH_SET', entityId: modelPhoto.id },
        }),
      ).toBe(1);

      const second = (await putDepth(owner, modelPhoto.id, map).expect(200)).body as Photo;
      expect(second.depthUrl).not.toBe(first.depthUrl);
    });

    it('refuses a map that does not fit, is not a PNG or is too big, keeping the old', async () => {
      const before = await prisma.photo.findUniqueOrThrow({ where: { id: modelPhoto.id } });
      const refused = async (file: Buffer, status: number, code: string) => {
        const res = await putDepth(owner, modelPhoto.id, file).expect(status);
        expect(codeOf(res)).toBe(code);
      };
      await refused(pngBytes(1024, 700), 422, 'DEPTH_MAP_MISMATCH');
      await refused(pngBytes(1600, 1200), 422, 'DEPTH_MAP_TOO_LARGE');
      await refused(jpegBytes(), 422, 'DEPTH_MAP_INVALID');
      const limit = 2 * 1024 * 1024;
      const tooBig = pngBytes(1024, 768, limit + 1 - pngBytes(1024, 768).length);
      await refused(tooBig, 413, 'DEPTH_MAP_TOO_LARGE');
      const after = await prisma.photo.findUniqueOrThrow({ where: { id: modelPhoto.id } });
      expect(after.depthStorageKey).toBe(before.depthStorageKey);
    });

    it('a depth map on a BIKE_ISLAND photo is refused with DEPTH_MAP_MODEL_ONLY', async () => {
      const island = (
        await upload(owner, {
          kind: 'BIKE_ISLAND',
          ownerType: 'BIKE_MODEL',
          ownerId: fleet.bikeModelId,
        }).expect(201)
      ).body as Photo;
      const put = await putDepth(owner, island.id, pngBytes(1, 1)).expect(422);
      expect(codeOf(put)).toBe('DEPTH_MAP_MODEL_ONLY');
    });

    it('takes and reads maps of model photos only, from the owner only', async () => {
      const evidence = (
        await upload(staff, { kind: 'VEHICLE_REAR', ownerId: contractId }).expect(201)
      ).body as Photo;
      const put = await putDepth(owner, evidence.id, pngBytes(1, 1)).expect(422);
      expect(codeOf(put)).toBe('DEPTH_MAP_MODEL_ONLY');
      const read = await owner.get(`/api/v1/photos/${evidence.id}/file`).expect(422);
      expect(codeOf(read)).toBe('DEPTH_MAP_MODEL_ONLY');
      await putDepth(staff, modelPhoto.id, pngBytes(1024, 768)).expect(403);
      await staff.get(`/api/v1/photos/${modelPhoto.id}/file`).expect(403);
      await putDepth(owner, 'cnosuchphoto', pngBytes(1024, 768)).expect(404);
      await owner.get(`/api/v1/photos/${modelPhoto.id}/file?part=other`).expect(400);
    });
  });

  describe('photo colours', () => {
    let modelPhoto: Photo;
    const putColor = (agent: Agent, id: string, color: string | null) =>
      agent.put(`/api/v1/photos/${id}/color`).set(csrf).send({ color });
    const colorLines = () =>
      prisma.auditLog.findMany({
        where: { action: 'PHOTO_COLOR_SET', entityId: modelPhoto.id },
        orderBy: { createdAt: 'asc' },
      });

    // A photo of its own for each test: neither sees the other's log lines.
    beforeEach(async () => {
      modelPhoto = (
        await upload(owner, { kind: 'BIKE_MODEL', ownerId: fleet.bikeModelId }).expect(201)
      ).body as Photo;
    });

    it('sets and clears the colour a model photo shows, logging each real change once', async () => {
      expect(modelPhoto.color).toBeNull();
      // Already for every colour: nothing to write down.
      await putColor(owner, modelPhoto.id, null).expect(200);
      expect(await colorLines()).toHaveLength(0);

      const red = (await putColor(owner, modelPhoto.id, 'RED').expect(200)).body as Photo;
      expect(red.color).toBe('RED');
      const again = (await putColor(owner, modelPhoto.id, 'RED').expect(200)).body as Photo;
      expect(again.color).toBe('RED');
      expect(await colorLines()).toHaveLength(1);
      const listed = await listOf('BIKE_MODEL', fleet.bikeModelId);
      expect(listed.find((photo) => photo.id === modelPhoto.id)?.color).toBe('RED');

      const cleared = (await putColor(owner, modelPhoto.id, null).expect(200)).body as Photo;
      expect(cleared.color).toBeNull();
      expect(await colorLines()).toMatchObject([
        { before: { color: null }, after: { color: 'RED' } },
        { before: { color: 'RED' }, after: { color: null } },
      ]);
    });

    it('refuses staff, evidence photos, unknown photos and unknown colours', async () => {
      await putColor(staff, modelPhoto.id, 'RED').expect(403);
      const evidence = (
        await upload(staff, { kind: 'VEHICLE_REAR', ownerId: contractId }).expect(201)
      ).body as Photo;
      const refused = await putColor(owner, evidence.id, 'RED').expect(422);
      expect(JSON.parse(refused.text) as Problem).toMatchObject({
        code: 'VALIDATION_FAILED',
        errors: [{ field: 'id', message: 'onlyModelPhotosColor' }],
      });
      await putColor(owner, 'cnosuchphoto', 'RED').expect(404);
      await putColor(owner, modelPhoto.id, 'PURPLE').expect(400);
      expect(await colorLines()).toHaveLength(0);
    });
  });

  it('completes the contract once every required photo is in, on the calendar too', async () => {
    for (const kind of REQUIRED_PHOTO_KINDS.CONTRACT) {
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
    expect(listed.data.length).toBeGreaterThanOrEqual(REQUIRED_PHOTO_KINDS.CONTRACT.length);
  });

  it('takes return photos for a contract and lists them apart from the handover ones', async () => {
    const rental = await rentNow(1);
    const photo = (
      await upload(staff, {
        ownerType: 'RETURN',
        kind: 'VEHICLE_FRONT',
        ownerId: rental.id,
      }).expect(201)
    ).body as Photo;
    expect(photo).toMatchObject({ ownerType: 'RETURN', ownerId: rental.id });
    expect(await listOf('RETURN', rental.id)).toHaveLength(1);
    expect(await listOf('CONTRACT', rental.id)).toHaveLength(0);
    const row = await prisma.photo.findUniqueOrThrow({ where: { id: photo.id } });
    expect(row.storageKey.startsWith(`returns/${rental.id}/`)).toBe(true);
  });

  it('refuses a kind that does not belong to the occasion, and an owner of another type', async () => {
    const wrongKind = await upload(staff, {
      ownerType: 'EXTENSION',
      kind: 'ODOMETER',
      ownerId: contractId,
    }).expect(400);
    expect((JSON.parse(wrongKind.text) as Problem).errors?.[0]?.field).toBe('kind');
    await upload(staff, { ownerType: 'SWAP_OLD', kind: 'ODOMETER', ownerId: contractId }).expect(
      404,
    );
  });

  it('lists what a returned contract and a swap still miss', async () => {
    const rental = await rentNow(2);
    const swapped = (
      await staff
        .post(`/api/v1/contracts/${rental.id}/swaps`)
        .set(csrf)
        .send({
          requestId: randomUUID(),
          toVehicleId: fleet.vehicleIds[3],
          swappedAt: new Date(Date.now() - HOUR_MS).toISOString(),
          fromOdometerKm: 210,
          fromFuelPercent: 75,
          toOdometerKm: 400,
          toFuelPercent: 100,
          reason: 'Thủng lốp',
          sendOldToMaintenance: false,
          unlicensedAcknowledged: true,
          acknowledgeConflicts: false,
        })
        .expect(201)
    ).body as Contract;
    expect(swapped.swaps[0]?.missingNewPhotoKinds).toHaveLength(5);
    await upload(staff, {
      ownerType: 'SWAP_NEW',
      kind: 'ODOMETER',
      ownerId: swapped.swaps[0]?.id ?? '',
    }).expect(201);
    expect((await contract(rental.id)).swaps[0]?.missingNewPhotoKinds).toHaveLength(4);
    await staff
      .post(`/api/v1/contracts/${rental.id}/return`)
      .set(csrf)
      .send({
        requestId: randomUUID(),
        returnedAt: new Date(Date.now() - 60_000).toISOString(),
        odometerKm: 420,
        fuelPercent: 75,
        itemsBack: { helmets: 1, raincoats: 0, registrationCopy: false },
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
    await upload(staff, { ownerType: 'RETURN', kind: 'VEHICLE_FRONT', ownerId: rental.id }).expect(
      201,
    );
    expect((await contract(rental.id)).return?.missingPhotoKinds).toEqual([
      'VEHICLE_REAR',
      'VEHICLE_LEFT',
      'VEHICLE_RIGHT',
      'ODOMETER',
    ]);
  });

  it('keeps an article photo in the public bucket with its size', async () => {
    const article = await prisma.article.create({
      data: { kind: 'GUIDE', createdById: (await prisma.user.findFirstOrThrow()).id },
    });
    const photo = (
      await upload(owner, {
        ownerType: 'ARTICLE',
        kind: 'ARTICLE_IMAGE',
        ownerId: article.id,
      }).expect(201)
    ).body as Photo;
    expect(photo).toMatchObject({
      kind: 'ARTICLE_IMAGE',
      ownerType: 'ARTICLE',
      ownerId: article.id,
      width: 1,
      height: 1,
    });
    const row = await prisma.photo.findUniqueOrThrow({ where: { id: photo.id } });
    expect(row.storageKey.startsWith(`articles/${article.id}/`)).toBe(true);
    const view = (await owner.post(`/api/v1/photos/${photo.id}/view`).set(csrf).expect(200))
      .body as PhotoView;
    expect(view.expiresAt).toBeNull();
    expect(view.url).toContain(row.storageKey);
    expect((await listOf('ARTICLE', article.id, owner)).map((item) => item.id)).toEqual([photo.id]);
    await owner.post(`/api/v1/photos/${photo.id}/hide`).set(csrf).expect(200);
    expect(await listOf('ARTICLE', article.id, owner)).toEqual([]);
  });

  it('answers 404 for an article photo whose article does not exist', async () => {
    const missing = await upload(owner, {
      ownerType: 'ARTICLE',
      kind: 'ARTICLE_IMAGE',
      ownerId: 'no-such-article',
    }).expect(404);
    expect((missing.body as Problem).code).toBe('NOT_FOUND');
  });

  it('stores the size of every photo it keeps', async () => {
    const photo = (await upload(staff, { kind: 'ODOMETER', ownerId: contractId }).expect(201))
      .body as Photo;
    expect(photo).toMatchObject({ width: 1, height: 1 });
  });
});
