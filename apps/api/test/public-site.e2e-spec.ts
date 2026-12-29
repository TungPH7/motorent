import type { NestExpressApplication } from '@nestjs/platform-express';
import { CHAT_APPS, DEFAULT_SECOND_APP, type ChatApp } from '@motorent/contracts/chat';
import type {
  PublicBikeModel,
  PublicBikeModelList,
  PublicSite,
} from '@motorent/contracts/public-site';
import { DEFAULT_THEME_SETTINGS } from '@motorent/contracts/themes';
import { shopDateOf } from '@motorent/contracts/shop-time';
import { randomUUID } from 'node:crypto';
import { Client } from 'pg';
import request from 'supertest';
import { Clock } from '../src/common/clock/clock';
import { PrismaService } from '../src/database/prisma.service';
import { createTestApp, csrf, loginAgent } from './support/http';
import { s3Env } from './support/s3mock';
import { seedFleet, type SeededFleet } from './support/seed-fleet';
import { seedUser } from './support/seed-user';

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;
/** No S3 is called: the site only builds public addresses from this base. */
const S3_BASE = 'http://s3.test';

const HANDLES: Partial<Record<ChatApp, string>> = {
  WHATSAPP: '84905000000',
  WECHAT: 'redride_dn',
  LINE: 'shopline',
};

const MODEL = {
  type: 'SCOOTER',
  licenseClass: 'A1',
  engineCc: 110,
  dayVnd: 120_000,
  weekVnd: 700_000,
  monthVnd: 2_000_000,
  hourVnd: 25_000,
  depositVnd: 2_000_000,
} as const;

/** Real time until a test pins it. */
let pinned: Date | null = null;
const clock = { now: () => pinned ?? new Date() };

describe('Public site (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let fleet: SeededFleet;
  let leadSlug: string;
  let returnAt: Date;

  const site = () => request(app.getHttpServer());

  async function modelWithVehicle(
    slug: string,
    options: { modelActive?: boolean; vehicleActive?: boolean; maintenance?: boolean } = {},
  ) {
    const model = await prisma.bikeModel.create({
      data: { ...MODEL, name: slug, slug, isActive: options.modelActive ?? true },
    });
    const plate = `43D1-${Math.floor(Math.random() * 900 + 100)}.${slug.length}`;
    const key = `${plate}${slug}`.replace(/[^A-Z0-9]/gi, '').toUpperCase();
    const vehicle = await prisma.vehicle.create({
      data: {
        plate,
        plateKey: key,
        activePlateKey: options.vehicleActive === false ? null : key,
        isActive: options.vehicleActive ?? true,
        technicalStatus: options.maintenance ? 'IN_MAINTENANCE' : 'AVAILABLE',
        bikeModelId: model.id,
        locationId: fleet.locationId,
        color: 'RED',
        purchasedOn: new Date('2026-11-02T00:00:00.000Z'),
        purchaseCondition: 'NEW',
        odometerKm: 10,
      },
    });
    return { model, vehicle };
  }

  /** Hands a bike to the guest, as staff enter it at the counter. */
  async function rentOut(vehicleId: string, paperNumber: string, days: number) {
    const staff = await loginAgent(app, 'hoa', 'staff-password-1');
    const { id: driverId } = await prisma.driver.findFirstOrThrow({
      where: { customerId: fleet.customerId },
    });
    const pickupAt = new Date(Date.now() + 60_000);
    const backAt = new Date(pickupAt.getTime() + days * DAY_MS);
    const rentVnd = days * MODEL.dayVnd;
    const res = await staff
      .post('/api/v1/contracts')
      .set(csrf)
      .send({
        requestId: randomUUID(),
        holdId: null,
        paperNumber,
        customerId: fleet.customerId,
        driverIds: [driverId],
        vehicleId,
        pickupAt: pickupAt.toISOString(),
        returnAt: backAt.toISOString(),
        delivery: null,
        paperRentVnd: rentVnd,
        paperDeliveryFeeVnd: 0,
        adjustmentReason: 'agreed',
        deposit: { amountVnd: 0, method: 'CASH' },
        payment: { rentVnd, method: 'CASH', foreignCash: null },
        itemsGiven: { helmets: 1, raincoats: 0, registrationCopy: false },
        pickupOdometerKm: 200,
        fuelPercent: 100,
        unlicensedAcknowledged: true,
        note: '',
        acknowledgeConflicts: false,
      })
      .expect(201);
    return { contractId: (res.body as { id: string }).id, backAt };
  }

  beforeAll(async () => {
    Object.assign(process.env, s3Env(S3_BASE));
    app = await createTestApp(undefined, [{ provide: Clock, useValue: clock }]);
    prisma = app.get(PrismaService);
    const owner = await seedUser(prisma, {
      username: 'chu',
      password: 'owner-password-1',
      role: 'OWNER',
    });
    await seedUser(prisma, { username: 'hoa', password: 'staff-password-1', role: 'STAFF' });
    fleet = await seedFleet(prisma, ['43C1-500.01', '43C1-500.02']);
    leadSlug = (await prisma.bikeModel.findUniqueOrThrow({ where: { id: fleet.bikeModelId } }))
      .slug;
    // The Lead: one bike rented out for a week from now, the other in the shop.
    await prisma.vehicle.update({
      where: { id: fleet.vehicleIds[1] },
      data: { technicalStatus: 'IN_MAINTENANCE' },
    });
    await prisma.customer.update({
      where: { id: fleet.customerId },
      data: { documentType: 'PASSPORT', documentNumber: 'C7654321', documentKey: 'C7654321' },
    });
    await prisma.driver.create({
      data: { customerId: fleet.customerId, fullName: 'Jane Smith', licenseClass: 'NONE' },
    });
    returnAt = (await rentOut(fleet.vehicleIds[0] ?? '', 'P-0101', 7)).backAt;

    // The Evo: free now; a cancelled hold over now and a hold three days out change nothing.
    const evo = await modelWithVehicle('public-evo');
    for (const [from, until, status] of [
      [-HOUR_MS, DAY_MS, 'CANCELLED'],
      [3 * DAY_MS, 5 * DAY_MS, 'HELD'],
    ] as const) {
      await prisma.hold.create({
        data: {
          vehicleId: evo.vehicle.id,
          customerId: fleet.customerId,
          createdById: owner.id,
          pickupAt: new Date(Date.now() + from),
          returnAt: new Date(Date.now() + until),
          status,
        },
      });
    }
    for (const hidden of [false, true]) {
      await prisma.photo.create({
        data: {
          clientId: randomUUID(),
          kind: 'BIKE_MODEL',
          ownerType: 'BIKE_MODEL',
          ownerId: evo.model.id,
          storageKey: `bike-models/${evo.model.id}/${hidden ? 'hidden' : 'shown'}.jpg`,
          receivedAt: new Date(),
          uploadedById: owner.id,
          hidden,
        },
      });
    }
    await modelWithVehicle('public-vision', { maintenance: true });
    await modelWithVehicle('public-retired', { modelActive: false });
    await modelWithVehicle('public-no-bike', { vehicleActive: false });

    const ownerAgent = await loginAgent(app, 'chu', 'owner-password-1');
    await ownerAgent
      .put('/api/v1/settings/chat')
      .set(csrf)
      .send({
        chatChannels: CHAT_APPS.map((app) => ({
          app,
          handle: HANDLES[app] ?? '',
          enabled: app === 'WHATSAPP' || app === 'WECHAT',
        })),
        googleRating: { stars: 4.8, reviewCount: 120 },
        googleReviewUrl: 'https://g.page/r/fake/review',
        secondApps: { ...DEFAULT_SECOND_APP, ko: 'LINE' },
      })
      .expect(200);
    await prisma.photo.create({
      data: {
        clientId: randomUUID(),
        kind: 'WECHAT_QR',
        ownerType: 'SHOP',
        ownerId: 'shop',
        storageKey: 'shop/shop/qr.jpg',
        receivedAt: new Date(),
        uploadedById: owner.id,
      },
    });
  }, 120_000);

  afterAll(async () => {
    await app.close();
  });

  it('tells a model free today, one back on a later date, and one in maintenance', async () => {
    const { data } = (await site().get('/api/v1/public/bike-models').expect(200))
      .body as PublicBikeModelList;
    const bySlug = new Map(data.map((model) => [model.slug, model]));
    expect(bySlug.get(leadSlug)?.availability).toEqual({
      status: 'BACK_ON',
      availableFrom: shopDateOf(returnAt),
    });
    expect(bySlug.get('public-evo')?.availability).toEqual({
      status: 'AVAILABLE_TODAY',
      availableFrom: null,
    });
    expect(bySlug.get('public-vision')?.availability).toEqual({
      status: 'MAINTENANCE',
      availableFrom: null,
    });
  });

  it('lists only models in use with a bike in use, and nothing private', async () => {
    const res = await site().get('/api/v1/public/bike-models').expect(200);
    const { data } = res.body as PublicBikeModelList;
    expect(data.map((model) => model.slug).sort()).toEqual(
      [leadSlug, 'public-evo', 'public-vision'].sort(),
    );
    expect(data.find((model) => model.slug === 'public-evo')?.photos).toEqual([
      {
        url: expect.stringMatching(/^http:\/\/s3\.test\/.+\/shown\.jpg$/) as unknown,
        depthUrl: null,
        width: null,
        height: null,
        color: null,
      },
    ]);
    const text = res.text;
    const secrets = ['Jane', 'P-0101', 'hidden.jpg', 'contracts/'];
    for (const secret of secrets) {
      expect(text).not.toContain(secret);
    }
    // Field names, as keys of the JSON: a word of a public text may well hold "note" or "purchase".
    const privateKeys = ['odometerKm', 'purchasedOn', 'purchaseCondition', 'warrantyUntil', 'note'];
    for (const key of privateKeys) {
      expect(text).not.toContain(`"${key}":`);
    }
    for (const id of [...fleet.vehicleIds, fleet.bikeModelId, fleet.customerId]) {
      expect(text).not.toContain(id);
    }
  });

  it('lists the electric ones first, then the scooters, then the manual ones; each by day price, then by name', async () => {
    // Each type is dearer than the one after it, so the type has to count before the price; the two
    // scooters of one price are made in the wrong order, so their names have to decide.
    const order = [
      { slug: 'order-electric', name: 'Order A', type: 'ELECTRIC', dayVnd: 900_000 },
      { slug: 'order-scooter-cheap', name: 'Order Z', type: 'SCOOTER', dayVnd: 700_000 },
      { slug: 'order-scooter-b', name: 'Order B', type: 'SCOOTER', dayVnd: 800_000 },
      { slug: 'order-scooter-c', name: 'Order C', type: 'SCOOTER', dayVnd: 800_000 },
      { slug: 'order-manual', name: 'Order D', type: 'MANUAL', dayVnd: 100_000 },
    ] as const;
    try {
      for (const model of [...order].reverse()) {
        const { model: made } = await modelWithVehicle(model.slug);
        await prisma.bikeModel.update({ where: { id: made.id }, data: model });
      }
      const { data } = (await site().get('/api/v1/public/bike-models').expect(200))
        .body as PublicBikeModelList;
      const slugs: readonly string[] = order.map(({ slug }) => slug);
      expect(data.map(({ slug }) => slug).filter((slug) => slugs.includes(slug))).toEqual(slugs);
      // The whole list keeps the order, the models of the other tests included.
      const TYPES = ['ELECTRIC', 'SCOOTER', 'MANUAL'];
      expect(data.map(({ slug }) => slug)).toEqual(
        [...data]
          .sort(
            (a, b) =>
              TYPES.indexOf(a.type) - TYPES.indexOf(b.type) ||
              a.dayVnd - b.dayVnd ||
              a.name.localeCompare(b.name),
          )
          .map(({ slug }) => slug),
      );
    } finally {
      const made = { slug: { in: order.map(({ slug }) => slug) } };
      await prisma.vehicle.deleteMany({ where: { bikeModel: made } });
      await prisma.bikeModel.deleteMany({ where: made });
    }
  });

  it('lists a depth map with its photo, and neither once the photo is hidden', async () => {
    const photo = await prisma.photo.findFirstOrThrow({
      where: { storageKey: { endsWith: '/shown.jpg' } },
    });
    await prisma.photo.update({
      where: { id: photo.id },
      data: { depthStorageKey: 'bike-models/x/shown.depth-n1.png', width: 1600, height: 1200 },
    });
    const evo = async () =>
      (await site().get('/api/v1/public/bike-models/public-evo').expect(200))
        .body as PublicBikeModel;
    expect((await evo()).photos).toEqual([
      {
        url: expect.stringMatching(/\/shown\.jpg$/) as unknown,
        depthUrl: `${process.env.S3_PUBLIC_BASE_URL}/bike-models/x/shown.depth-n1.png`,
        width: 1600,
        height: 1200,
        color: null,
      },
    ]);

    const ownerAgent = await loginAgent(app, 'chu', 'owner-password-1');
    await ownerAgent.post(`/api/v1/photos/${photo.id}/hide`).set(csrf).expect(200);
    expect((await evo()).photos).toEqual([]);
  });

  const addPhoto = async (
    kind: 'HOME_HERO_WIDE' | 'HOME_HERO_TALL' | 'BIKE_ISLAND' | 'BIKE_MODEL',
    ownerId: string,
    name: string,
    receivedAt: Date,
  ) => {
    const { id: uploadedById } = await prisma.user.findFirstOrThrow({ where: { role: 'OWNER' } });
    return prisma.photo.create({
      data: {
        clientId: randomUUID(),
        kind,
        ownerType: ownerId === 'shop' ? 'SHOP' : 'BIKE_MODEL',
        ownerId,
        storageKey: `site/${name}.jpg`,
        receivedAt,
        uploadedById,
        width: 1600,
        height: 900,
      },
    });
  };
  const image = (name: string) => ({
    url: `${process.env.S3_PUBLIC_BASE_URL}/site/${name}.jpg`,
    width: 1600,
    height: 900,
  });

  it('homeHero gives the newest wide and tall hero, null once hidden', async () => {
    const homeHero = async () =>
      ((await site().get('/api/v1/public/site').expect(200)).body as PublicSite).homeHero;
    expect(await homeHero()).toEqual({ wide: null, tall: null });

    await addPhoto('HOME_HERO_WIDE', 'shop', 'wide-old', new Date(Date.now() - DAY_MS));
    const wide = await addPhoto('HOME_HERO_WIDE', 'shop', 'wide-new', new Date());
    const tall = await addPhoto('HOME_HERO_TALL', 'shop', 'tall', new Date());
    expect(await homeHero()).toEqual({ wide: image('wide-new'), tall: image('tall') });

    await prisma.photo.updateMany({
      where: { kind: { in: [wide.kind, tall.kind] } },
      data: { hidden: true },
    });
    expect(await homeHero()).toEqual({ wide: null, tall: null });
  });

  it('a model lists only BIKE_MODEL photos and gives island and islandLandmark separately', async () => {
    const vision = await prisma.bikeModel.update({
      where: { slug: 'public-vision' },
      data: { islandLandmark: 'DRAGON_BRIDGE' },
    });
    await addPhoto('BIKE_MODEL', vision.id, 'vision', new Date());
    await addPhoto('BIKE_ISLAND', vision.id, 'island-old', new Date(Date.now() - DAY_MS));
    await addPhoto('BIKE_ISLAND', vision.id, 'island-new', new Date());

    const one = (await site().get('/api/v1/public/bike-models/public-vision').expect(200))
      .body as PublicBikeModel;
    expect(one.photos).toEqual([{ ...image('vision'), depthUrl: null, color: null }]);
    expect(one.island).toEqual(image('island-new'));
    expect(one.islandLandmark).toBe('DRAGON_BRIDGE');

    const { data } = (await site().get('/api/v1/public/bike-models').expect(200))
      .body as PublicBikeModelList;
    expect(data.find((model) => model.slug === 'public-vision')).toEqual(one);
    expect(data.find((model) => model.slug === leadSlug)).toMatchObject({
      island: null,
      islandLandmark: null,
    });
  });

  it('answers 404 for an unknown slug', async () => {
    const one = (await site().get('/api/v1/public/bike-models/public-evo').expect(200))
      .body as PublicBikeModel;
    expect(one).toMatchObject({ slug: 'public-evo', dayVnd: 120_000 });
    for (const slug of ['nope', 'public-retired', 'Not%20A%20Slug', 'x'.repeat(300)]) {
      const res = await site().get(`/api/v1/public/bike-models/${slug}`).expect(404);
      expect((res.body as { code: string }).code).toBe('NOT_FOUND');
    }
  });

  it('shows only the chat channels switched on, with the WeChat QR', async () => {
    const body = (await site().get('/api/v1/public/site').expect(200)).body as PublicSite;
    expect(body.chatChannels).toEqual([
      { app: 'WHATSAPP', handle: '84905000000' },
      { app: 'WECHAT', handle: 'redride_dn' },
    ]);
    expect(body.secondApps).toEqual({ ...DEFAULT_SECOND_APP, ko: 'LINE' });
    expect(body.wechatQrUrl).toMatch(/^http:\/\/s3\.test\/.+\/shop\/shop\/qr\.jpg$/);
    expect(body.delivery).toEqual({ freeDistanceMeters: 2_000, feePerKmVnd: 15_000 });
    expect(body.googleRating).toEqual({ stars: 4.8, reviewCount: 120 });
    expect(body.googleReviewUrl).toBe('https://g.page/r/fake/review');
    expect(body.mapPoint).toBeNull();
    expect(body.measurement).toBeNull();
    expect(body.naverVerification).toBeNull();
  });

  it('sends the measurement ids once there is a GA4 id or an Ads id', async () => {
    const owner = await loginAgent(app, 'chu', 'owner-password-1');
    const ids = {
      ga4Id: null,
      adsId: 'AW-123456789',
      adsChatLabel: 'Chat_label-1',
      adsCallLabel: null,
      naverVerification: 'naver0123456789',
    };
    await owner.put('/api/v1/settings/measurement').set(csrf).send(ids).expect(200);
    const body = (await site().get('/api/v1/public/site').expect(200)).body as PublicSite;
    expect(body.measurement).toEqual({
      ga4Id: null,
      adsId: 'AW-123456789',
      adsChatLabel: 'Chat_label-1',
      adsCallLabel: null,
    });
    expect(body.naverVerification).toBe('naver0123456789');

    // Labels alone measure nothing: the Naver code still shows.
    await owner
      .put('/api/v1/settings/measurement')
      .set(csrf)
      .send({ ...ids, adsId: null })
      .expect(200);
    const labelsOnly = (await site().get('/api/v1/public/site').expect(200)).body as PublicSite;
    expect(labelsOnly.measurement).toBeNull();
    expect(labelsOnly.naverVerification).toBe('naver0123456789');
    await owner
      .put('/api/v1/settings/measurement')
      .set(csrf)
      .send({ ...ids, adsId: null, adsChatLabel: null, naverVerification: null })
      .expect(200);
  });

  describe("today's theme", () => {
    const activeTheme = async (at: string) => {
      pinned = new Date(at);
      try {
        const body = (await site().get('/api/v1/public/site').expect(200)).body as PublicSite;
        return body.activeTheme;
      } finally {
        // Back to real time at once: the owner's session is checked against the clock too.
        pinned = null;
      }
    };

    it('is the one whose days hold the shop date, and null when it is switched off', async () => {
      expect(await activeTheme('2026-12-24T10:00:00+07:00')).toBe('CHRISTMAS');
      expect(await activeTheme('2026-06-15T10:00:00+07:00')).toBeNull();
      const owner = await loginAgent(app, 'chu', 'owner-password-1');
      const off = {
        ...DEFAULT_THEME_SETTINGS,
        CHRISTMAS: { ...DEFAULT_THEME_SETTINGS.CHRISTMAS, enabled: false },
      };
      await owner.put('/api/v1/settings/themes').set(csrf).send(off).expect(200);
      expect(await activeTheme('2026-12-24T10:00:00+07:00')).toBeNull();
      await owner.put('/api/v1/settings/themes').set(csrf).send(DEFAULT_THEME_SETTINGS).expect(200);
    });

    it('changes at midnight of the shop, not of UTC', async () => {
      expect(await activeTheme('2027-01-01T16:59:00Z')).toBe('CHRISTMAS');
      expect(await activeTheme('2027-01-01T17:00:00Z')).toBeNull();
    });
  });

  it('lists each bike in use of a model, the free one first, without a query per bike', async () => {
    const { model, vehicle: free } = await modelWithVehicle('public-air');
    const addBike = (plate: string, data: { isActive?: boolean; maintenance?: boolean }) => {
      const key = plate.replace(/[^A-Z0-9]/gi, '');
      return prisma.vehicle.create({
        data: {
          plate,
          plateKey: key,
          activePlateKey: data.isActive === false ? null : key,
          isActive: data.isActive ?? true,
          technicalStatus: data.maintenance ? 'IN_MAINTENANCE' : 'AVAILABLE',
          bikeModelId: model.id,
          locationId: fleet.locationId,
          color: 'WHITE',
          purchasedOn: new Date('2026-11-02T00:00:00.000Z'),
          purchaseCondition: 'NEW',
          odometerKm: 10,
        },
      });
    };
    // Queries are counted at the driver, so one behind a Prisma relation counts too.
    const queries = jest.spyOn(Client.prototype, 'query');
    const read = async () => {
      queries.mockClear();
      const res = await site().get('/api/v1/public/bike-models/public-air').expect(200);
      return { model: res.body as PublicBikeModel, queries: queries.mock.calls.length };
    };

    try {
      const oneBike = await read();
      // Plates run against the order by status, so the status has to count first.
      await prisma.vehicle.update({
        where: { id: free.id },
        data: { plate: '43T1-000.03', color: 'RED', modelYear: 2025 },
      });
      const rented = await addBike('43T1-000.02', {});
      await addBike('43T1-000.01', { maintenance: true });
      await addBike('43T1-000.00', { isActive: false });
      const { backAt } = await rentOut(rented.id, 'P-0102', 3);

      const fourBikes = await read();
      expect(fourBikes.model.units).toStrictEqual([
        {
          plate: '43T1-000.03',
          color: 'RED',
          modelYear: 2025,
          availability: { status: 'AVAILABLE_TODAY', availableFrom: null },
        },
        {
          plate: '43T1-000.02',
          color: 'WHITE',
          modelYear: null,
          availability: { status: 'BACK_ON', availableFrom: shopDateOf(backAt) },
        },
        {
          plate: '43T1-000.01',
          color: 'WHITE',
          modelYear: null,
          availability: { status: 'MAINTENANCE', availableFrom: null },
        },
      ]);
      expect(oneBike.queries).toBeGreaterThan(0);
      expect(fourBikes.queries).toBe(oneBike.queries);
    } finally {
      queries.mockRestore();
    }
  });

  it('never calls a bike a guest still has free today: back today, then on no known day', async () => {
    const { model, vehicle: swapped } = await modelWithVehicle('public-late');
    const key = '43T100011';
    const late = await prisma.vehicle.create({
      data: {
        plate: '43T1-000.11',
        plateKey: key,
        activePlateKey: key,
        bikeModelId: model.id,
        locationId: fleet.locationId,
        color: 'WHITE',
        purchasedOn: new Date('2026-11-02T00:00:00.000Z'),
        purchaseCondition: 'NEW',
        odometerKm: 200,
      },
    });
    await prisma.vehicle.update({ where: { id: swapped.id }, data: { plate: '43T1-000.12' } });
    const { contractId, backAt } = await rentOut(swapped.id, 'P-0103', 3);
    const read = async (at: Date) => {
      pinned = at;
      try {
        const res = await site().get('/api/v1/public/bike-models/public-late').expect(200);
        const { availability, units } = res.body as PublicBikeModel;
        return { availability, units: units.map((unit) => [unit.plate, unit.availability]) };
      } finally {
        pinned = null;
      }
    };
    const free = { status: 'AVAILABLE_TODAY', availableFrom: null };
    const backToday = { status: 'BACK_ON', availableFrom: shopDateOf(backAt) };
    const overdue = { status: 'BACK_ON', availableFrom: null };
    const lastMoment = new Date(backAt.getTime() - 1);

    expect(await read(lastMoment)).toEqual({
      availability: free,
      units: [
        ['43T1-000.11', free],
        ['43T1-000.12', backToday],
      ],
    });
    // The guest takes the other bike half way: only that one is still out.
    const { id: createdById } = await prisma.user.findFirstOrThrow({ where: { role: 'OWNER' } });
    await prisma.vehicleSwap.create({
      data: {
        requestId: randomUUID(),
        contractId,
        fromVehicleId: swapped.id,
        toVehicleId: late.id,
        swappedAt: new Date(backAt.getTime() - DAY_MS),
        fromOdometerKm: 210,
        fromFuelPercent: 100,
        toOdometerKm: 200,
        toPriorOdometerKm: 200,
        toFuelPercent: 100,
        reason: 'flat tyre',
        createdById,
      },
    });
    await prisma.contract.update({ where: { id: contractId }, data: { vehicleId: late.id } });
    expect((await read(backAt)).units).toEqual([
      ['43T1-000.12', free],
      ['43T1-000.11', overdue],
    ]);
    // With no other bike to rent, the model says the same.
    await prisma.vehicle.update({
      where: { id: swapped.id },
      data: { technicalStatus: 'IN_MAINTENANCE' },
    });
    expect((await read(lastMoment)).availability).toEqual(backToday);
    expect((await read(backAt)).availability).toEqual(overdue);
  });

  it('lists a photo with the colour it shows', async () => {
    const { model } = await modelWithVehicle('public-colour');
    const photo = await addPhoto('BIKE_MODEL', model.id, 'air-blue', new Date());
    await prisma.photo.update({ where: { id: photo.id }, data: { color: 'BLUE' } });
    const one = (await site().get('/api/v1/public/bike-models/public-colour').expect(200))
      .body as PublicBikeModel;
    expect(one.photos).toEqual([{ ...image('air-blue'), depthUrl: null, color: 'BLUE' }]);
  });

  it('sends a short public cache header', async () => {
    for (const path of ['/site', '/bike-models', '/bike-models/public-evo']) {
      const res = await site().get(`/api/v1/public${path}`).expect(200);
      expect(res.headers['cache-control']).toBe('public, max-age=15');
    }
  });
});
