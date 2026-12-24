import type { NestExpressApplication } from '@nestjs/platform-express';
import { CHAT_APPS, DEFAULT_SECOND_APP } from '@motorent/contracts/chat';
import { DEFAULT_MEASUREMENT_SETTINGS } from '@motorent/contracts/measurement';
import { DEFAULT_THEME_SETTINGS, type ThemeSettings } from '@motorent/contracts/themes';
import { WEEKDAYS, type ShopSettings } from '@motorent/contracts/settings';
import request from 'supertest';
import { PrismaService } from '../src/database/prisma.service';
import { SHOP_SETTINGS_ID } from '../src/modules/settings/settings.defaults';
import { createTestApp, csrf, loginAgent } from './support/http';
import { seedUser } from './support/seed-user';

type Agent = Awaited<ReturnType<typeof loginAgent>>;

const week = WEEKDAYS.map((day) => ({
  day,
  closed: day === 'SUN',
  opensAt: '07:30',
  closesAt: '21:00',
}));

const settings = {
  shopName: 'Tiệm xe Sông Hàn',
  shortName: 'Sông Hàn',
  phone: '0905 000 000',
  address: '1 Bạch Đằng, Đà Nẵng',
  email: 'shop@example.com',
  openingHours: week,
  mapPoint: null,
  delivery: { freeDistanceMeters: 3_000, feePerKmVnd: 20_000 },
};

describe('Shop settings, locations and fee items (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let owner: Agent;
  let staff: Agent;

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    await seedUser(prisma, { username: 'chu', password: 'owner-password-1', role: 'OWNER' });
    await seedUser(prisma, { username: 'hoa', password: 'staff-password-1', role: 'STAFF' });
    owner = await loginAgent(app, 'chu', 'owner-password-1');
    staff = await loginAgent(app, 'hoa', 'staff-password-1');
  });

  afterAll(async () => {
    await app.close();
  });

  const auditRow = (action: string, entityId?: string) =>
    prisma.auditLog.findFirst({ where: { action, ...(entityId ? { entityId } : {}) } });

  const chat = (overrides: Record<string, { handle: string; enabled: boolean }>) =>
    CHAT_APPS.map((app) => ({ app, handle: '', enabled: false, ...overrides[app] }));

  it('starts with the delivery rule of the spec and no shop name', async () => {
    const res = await owner.get('/api/v1/settings').expect(200);
    expect(res.body).toEqual({
      shopName: '',
      shortName: '',
      phone: '',
      address: '',
      email: '',
      openingHours: null,
      mapPoint: null,
      delivery: { freeDistanceMeters: 2_000, feePerKmVnd: 15_000 },
      chatChannels: chat({}),
      secondApps: DEFAULT_SECOND_APP,
      googleReviewUrl: '',
      googleRating: null,
      themes: DEFAULT_THEME_SETTINGS,
      measurement: DEFAULT_MEASUREMENT_SETTINGS,
    });
  });

  it('lets the owner change the settings, with an audit row', async () => {
    const res = await owner.put('/api/v1/settings').set(csrf).send(settings).expect(200);
    // The chat settings are saved apart (PUT /settings/chat) and left as they were.
    const saved = {
      ...settings,
      chatChannels: chat({}),
      secondApps: DEFAULT_SECOND_APP,
      googleReviewUrl: '',
      googleRating: null,
      themes: DEFAULT_THEME_SETTINGS,
      measurement: DEFAULT_MEASUREMENT_SETTINGS,
    };
    expect(res.body).toEqual(saved);
    expect((await owner.get('/api/v1/settings').expect(200)).body).toEqual(saved);
    const audit = await auditRow('SETTINGS_UPDATED');
    expect(audit).toMatchObject({
      entityType: 'ShopSettings',
      before: { shopName: '', delivery: { feePerKmVnd: 15_000 } },
      after: { shopName: 'Tiệm xe Sông Hàn', delivery: { feePerKmVnd: 20_000 } },
    });
  });

  it('saves the chat channels, normalising numbers, and refuses a channel on without a valid handle', async () => {
    const refused = await owner
      .put('/api/v1/settings/chat')
      .set(csrf)
      .send({
        chatChannels: chat({ ZALO: { handle: '', enabled: true } }),
        googleRating: null,
        googleReviewUrl: '',
        secondApps: DEFAULT_SECOND_APP,
      })
      .expect(400);
    expect(refused.body).toMatchObject({
      code: 'VALIDATION_FAILED',
      errors: [{ field: `chatChannels.${CHAT_APPS.indexOf('ZALO')}.handle` }],
    });

    const saved = await owner
      .put('/api/v1/settings/chat')
      .set(csrf)
      .send({
        chatChannels: chat({
          WHATSAPP: { handle: '+84 905-000 000', enabled: true },
          // Switched off: its handle is kept as typed and not checked.
          LINE: { handle: 'x', enabled: false },
        }),
        googleRating: null,
        googleReviewUrl: '',
        secondApps: DEFAULT_SECOND_APP,
      })
      .expect(200);
    expect(saved.body).toMatchObject({
      chatChannels: chat({
        WHATSAPP: { handle: '84905000000', enabled: true },
        LINE: { handle: 'x', enabled: false },
      }),
    });
    expect((await owner.get('/api/v1/settings').expect(200)).body).toMatchObject({
      chatChannels: (saved.body as { chatChannels: unknown }).chatChannels,
    });
    expect(await auditRow('SETTINGS_UPDATED')).not.toBeNull();
    await staff
      .put('/api/v1/settings/chat')
      .set(csrf)
      .send({
        chatChannels: chat({}),
        googleRating: null,
        googleReviewUrl: '',
        secondApps: DEFAULT_SECOND_APP,
      })
      .expect(403);
  });

  it("keeps each language's second app, audited with the channels, and refuses WhatsApp", async () => {
    const send = (secondApps: unknown) =>
      owner
        .put('/api/v1/settings/chat')
        .set(csrf)
        .send({ chatChannels: chat({}), googleRating: null, googleReviewUrl: '', secondApps });
    await send({ ...DEFAULT_SECOND_APP, ko: 'WHATSAPP' }).expect(400);
    const secondApps = { ...DEFAULT_SECOND_APP, ko: 'LINE' };
    const saved = await send(secondApps).expect(200);
    expect(saved.body).toMatchObject({ secondApps });
    expect((await owner.get('/api/v1/settings').expect(200)).body).toMatchObject({ secondApps });
    const rows = await prisma.auditLog.findMany({
      where: { action: 'SETTINGS_UPDATED' },
      orderBy: { createdAt: 'desc' },
      take: 1,
    });
    expect(rows[0]).toMatchObject({
      before: { secondApps: DEFAULT_SECOND_APP },
      after: { secondApps },
    });
  });

  it('keeps a Google review link, https only', async () => {
    const link = 'https://g.page/r/fake-shop/review';
    await owner
      .put('/api/v1/settings/chat')
      .set(csrf)
      .send({
        chatChannels: chat({}),
        googleRating: null,
        googleReviewUrl: 'http://g.page/r/fake-shop/review',
        secondApps: DEFAULT_SECOND_APP,
      })
      .expect(400);
    const saved = await owner
      .put('/api/v1/settings/chat')
      .set(csrf)
      .send({
        chatChannels: chat({}),
        googleRating: null,
        googleReviewUrl: link,
        secondApps: DEFAULT_SECOND_APP,
      })
      .expect(200);
    expect(saved.body).toMatchObject({ googleReviewUrl: link });
    // The shop's other settings are left as they were.
    const shop = (await owner.get('/api/v1/settings').expect(200)).body as { shopName: string };
    expect(shop.shopName).toBe(settings.shopName);
  });

  it("keeps the shop's map point", async () => {
    const mapPoint = { lat: 16.0544, lng: 108.2022 };
    const saved = await owner
      .put('/api/v1/settings')
      .set(csrf)
      .send({ ...settings, mapPoint })
      .expect(200);
    expect(saved.body).toMatchObject({ mapPoint });
    expect((await owner.get('/api/v1/settings').expect(200)).body).toMatchObject({ mapPoint });
    expect(
      (await request(app.getHttpServer()).get('/api/v1/public/site').expect(200)).body,
    ).toMatchObject({
      mapPoint,
    });
    const audit = await prisma.auditLog.findFirst({
      where: { action: 'SETTINGS_UPDATED' },
      orderBy: { createdAt: 'desc' },
    });
    expect(audit).toMatchObject({ before: { mapPoint: null }, after: { mapPoint } });

    await owner.put('/api/v1/settings').set(csrf).send(settings).expect(200);
    expect((await owner.get('/api/v1/settings').expect(200)).body).toMatchObject({
      mapPoint: null,
    });
    expect(
      (await request(app.getHttpServer()).get('/api/v1/public/site').expect(200)).body,
    ).toMatchObject({
      mapPoint: null,
    });
    await owner
      .put('/api/v1/settings')
      .set(csrf)
      .send({ ...settings, mapPoint: { lat: 108.2022, lng: 16.0544 } })
      .expect(400);
  });

  it('keeps the Google rating', async () => {
    const body = {
      chatChannels: chat({}),
      googleReviewUrl: 'https://g.page/r/fake-shop/review',
      secondApps: DEFAULT_SECOND_APP,
    };
    const googleRating = { stars: 4.8, reviewCount: 120 };
    const saved = await owner
      .put('/api/v1/settings/chat')
      .set(csrf)
      .send({ ...body, googleRating })
      .expect(200);
    expect(saved.body).toMatchObject({ googleRating });
    expect(
      (await request(app.getHttpServer()).get('/api/v1/public/site').expect(200)).body,
    ).toMatchObject({ googleRating, googleReviewUrl: body.googleReviewUrl });
    const audit = await prisma.auditLog.findFirst({
      where: { action: 'SETTINGS_UPDATED' },
      orderBy: { createdAt: 'desc' },
    });
    expect(audit).toMatchObject({ before: { googleRating: null }, after: { googleRating } });

    await owner
      .put('/api/v1/settings/chat')
      .set(csrf)
      .send({ ...body, googleRating: { stars: 4.85, reviewCount: 120 } })
      .expect(400);
    await owner
      .put('/api/v1/settings/chat')
      .set(csrf)
      .send({ ...body, googleRating: null })
      .expect(200);
    expect((await owner.get('/api/v1/settings').expect(200)).body).toMatchObject({
      googleRating: null,
    });
  });

  it('saves the holiday themes with an audit row, and refuses a bad range or a non-owner', async () => {
    const themes: ThemeSettings = {
      ...DEFAULT_THEME_SETTINGS,
      CHRISTMAS: { enabled: false, startOffset: -3, endOffset: 4 },
      FIREWORKS: { enabled: true, startsOn: '2027-04-28', endsOn: '2027-05-02' },
    };
    const saved = await owner.put('/api/v1/settings/themes').set(csrf).send(themes).expect(200);
    expect(saved.body).toMatchObject({ themes });
    expect((await owner.get('/api/v1/settings').expect(200)).body).toMatchObject({ themes });
    const audit = await prisma.auditLog.findFirst({ where: { action: 'SETTINGS_THEMES_UPDATED' } });
    expect(audit).toMatchObject({
      entityType: 'ShopSettings',
      before: { themes: DEFAULT_THEME_SETTINGS },
      after: { themes },
    });

    const backwards = { ...themes, TET: { enabled: true, startOffset: 3, endOffset: -3 } };
    const refused = await owner.put('/api/v1/settings/themes').set(csrf).send(backwards);
    expect(refused.status).toBe(400);
    await staff.put('/api/v1/settings/themes').set(csrf).send(themes).expect(403);
    expect(await prisma.auditLog.count({ where: { action: 'SETTINGS_THEMES_UPDATED' } })).toBe(1);
  });

  it('saves the measurement ids with an audit row, and refuses a bad id or a non-owner', async () => {
    const ids = {
      ga4Id: 'G-AB12CD34',
      adsId: 'AW-123456789',
      adsChatLabel: 'Chat_label-1',
      adsCallLabel: 'Call_label-1',
      naverVerification: 'naver0123456789',
    };
    const saved = await owner.put('/api/v1/settings/measurement').set(csrf).send(ids).expect(200);
    expect(saved.body).toMatchObject({ measurement: ids });
    expect((await owner.get('/api/v1/settings').expect(200)).body).toMatchObject({
      measurement: ids,
    });
    const audit = await auditRow('SETTINGS_MEASUREMENT_UPDATED');
    expect(audit).toMatchObject({
      entityType: 'ShopSettings',
      before: { measurement: DEFAULT_MEASUREMENT_SETTINGS },
      after: { measurement: ids },
    });

    const refused = await owner
      .put('/api/v1/settings/measurement')
      .set(csrf)
      .send({ ...ids, ga4Id: 'g-ab12' });
    expect(refused.status).toBe(400);
    expect(JSON.stringify(refused.body)).toContain('ga4Id');
    await staff.put('/api/v1/settings/measurement').set(csrf).send(ids).expect(403);

    // Empty strings switch an id off.
    const cleared = await owner
      .put('/api/v1/settings/measurement')
      .set(csrf)
      .send({ ...ids, adsId: '', adsChatLabel: ' ' })
      .expect(200);
    expect((cleared.body as ShopSettings).measurement).toMatchObject({
      adsId: null,
      adsChatLabel: null,
    });
    expect(await prisma.auditLog.count({ where: { action: 'SETTINGS_MEASUREMENT_UPDATED' } })).toBe(
      2,
    );
  });

  it('falls back to the default themes when the stored value is damaged', async () => {
    await prisma.shopSettings.update({
      where: { id: SHOP_SETTINGS_ID },
      data: { siteThemes: { TET: 'nope' } },
    });
    expect((await owner.get('/api/v1/settings').expect(200)).body).toMatchObject({
      themes: DEFAULT_THEME_SETTINGS,
    });
  });

  it('refuses half a rating in the database', async () => {
    await expect(
      prisma.shopSettings.update({
        where: { id: SHOP_SETTINGS_ID },
        data: { googleRatingTenths: 48, googleReviewCount: null },
      }),
    ).rejects.toThrow();
    await expect(
      prisma.shopSettings.update({
        where: { id: SHOP_SETTINGS_ID },
        data: { mapLat: 16.05, mapLng: null },
      }),
    ).rejects.toThrow();
  });

  it('refuses a map point or a rating out of range in the database', async () => {
    const where = { id: SHOP_SETTINGS_ID };
    const refused: Record<string, Parameters<typeof prisma.shopSettings.update>[0]['data']> = {
      latitude: { mapLat: 100, mapLng: 10 },
      longitude: { mapLat: 10, mapLng: 181 },
      'rating below 1.0': { googleRatingTenths: 9, googleReviewCount: 5 },
      'rating above 5.0': { googleRatingTenths: 51, googleReviewCount: 5 },
      'no reviews': { googleRatingTenths: 48, googleReviewCount: 0 },
      'too many reviews': { googleRatingTenths: 48, googleReviewCount: 1_000_001 },
    };
    for (const [name, data] of Object.entries(refused)) {
      const outcome = await prisma.shopSettings.update({ where, data }).then(
        () => 'stored',
        () => 'refused',
      );
      expect({ name, outcome }).toEqual({ name, outcome: 'refused' });
    }
  });

  it('rejects opening hours that close before they open, naming the field', async () => {
    const hours = week.map((d, i) => (i === 0 ? { ...d, closesAt: '06:00' } : d));
    const res = await owner
      .put('/api/v1/settings')
      .set(csrf)
      .send({ ...settings, openingHours: hours })
      .expect(400);
    const body = JSON.parse(res.text) as { code: string; errors: { field?: string }[] };
    expect(body.code).toBe('VALIDATION_FAILED');
    expect(body.errors.map((e) => e.field)).toContain('openingHours.0.closesAt');
  });

  it('lets staff read everything here but change nothing', async () => {
    await staff.get('/api/v1/settings').expect(200);
    await staff.get('/api/v1/locations').expect(200);
    await staff.get('/api/v1/fee-items').expect(200);
    for (const res of [
      await staff.put('/api/v1/settings').set(csrf).send(settings),
      await staff.post('/api/v1/locations').set(csrf).send({ name: 'Cơ sở 2', address: 'x' }),
      await staff.post('/api/v1/fee-items').set(csrf).send({ name: 'Mất mũ', amountVnd: 150_000 }),
    ]) {
      expect(res.status).toBe(403);
      expect(JSON.parse(res.text)).toMatchObject({ code: 'FORBIDDEN' });
    }
  });

  it('creates and updates locations, with audit rows', async () => {
    const created = await owner
      .post('/api/v1/locations')
      .set(csrf)
      .send({ name: ' Cơ sở 1 ', address: '1 Bạch Đằng' })
      .expect(201);
    const location = created.body as { id: string };
    expect(location).toMatchObject({ name: 'Cơ sở 1', address: '1 Bạch Đằng', isActive: true });

    await owner
      .patch(`/api/v1/locations/${location.id}`)
      .set(csrf)
      .send({ name: 'Cơ sở Bạch Đằng', address: '1 Bạch Đằng', isActive: true })
      .expect(200);
    const list = await owner.get('/api/v1/locations').expect(200);
    expect(list.body).toMatchObject({ data: [{ id: location.id, name: 'Cơ sở Bạch Đằng' }] });
    expect(await auditRow('LOCATION_CREATED', location.id)).toMatchObject({ before: null });
    expect(await auditRow('LOCATION_UPDATED', location.id)).toMatchObject({
      before: { name: 'Cơ sở 1' },
      after: { name: 'Cơ sở Bạch Đằng' },
    });
  });

  it('creates, updates and retires fee items, with audit rows', async () => {
    const created = await owner
      .post('/api/v1/fee-items')
      .set(csrf)
      .send({ name: 'Mất mũ bảo hiểm', amountVnd: 150_000 })
      .expect(201);
    const item = created.body as { id: string };
    await owner
      .patch(`/api/v1/fee-items/${item.id}`)
      .set(csrf)
      .send({ name: 'Mất mũ bảo hiểm', amountVnd: 200_000, isActive: false })
      .expect(200);
    const list = await owner.get('/api/v1/fee-items').expect(200);
    expect(list.body).toMatchObject({
      data: [{ id: item.id, amountVnd: 200_000, isActive: false }],
    });
    expect(await auditRow('FEE_ITEM_CREATED', item.id)).not.toBeNull();
    expect(await auditRow('FEE_ITEM_UPDATED', item.id)).toMatchObject({
      before: { amountVnd: 150_000, isActive: true },
      after: { amountVnd: 200_000, isActive: false },
    });
  });

  it('answers 404 NOT_FOUND for an unknown location or fee item', async () => {
    for (const path of ['/api/v1/locations/nope', '/api/v1/fee-items/nope']) {
      const res = await owner
        .patch(path)
        .set(csrf)
        .send(
          path.includes('locations')
            ? { name: 'x', address: 'y', isActive: true }
            : { name: 'x', amountVnd: 1, isActive: true },
        );
      expect(res.status).toBe(404);
      expect(JSON.parse(res.text)).toMatchObject({ code: 'NOT_FOUND' });
    }
  });
});
