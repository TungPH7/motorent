import type { NestExpressApplication } from '@nestjs/platform-express';
import type { Article, ArticleListItem } from '@motorent/contracts/articles';
import type { ShopValueChoice } from '@motorent/contracts/shop-values';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../src/database/prisma.service';
import { createTestApp, csrf, loginAgent } from './support/http';
import { seedUser } from './support/seed-user';

type Agent = Awaited<ReturnType<typeof loginAgent>>;
type Problem = { code: string; errors?: { field?: string; message: string }[] };

function doc(text: string): unknown {
  return { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] };
}

function draft(over: Record<string, unknown> = {}): Record<string, unknown> {
  return { title: 'Title', slug: '', description: '', body: doc('Hello'), ...over };
}

describe('Articles (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let owner: Agent;
  let writer: Agent;
  let staff: Agent;
  let ownerId: string;

  const create = (agent: Agent, locale: string, over: Record<string, unknown> = {}) =>
    agent
      .post('/api/v1/articles')
      .set(csrf)
      .send({ kind: 'GUIDE', locale, draft: draft(over) });

  const save = (
    agent: Agent,
    id: string,
    locale: string,
    baseRevision: number | null,
    over: Record<string, unknown> = {},
  ) =>
    agent
      .put(`/api/v1/articles/${id}/translations/${locale}`)
      .set(csrf)
      .send({ baseRevision, ...draft(over) });

  const tab = (article: Article, locale: string) =>
    article.translations.find((t) => t.locale === locale);

  const addPhoto = async (articleId: string): Promise<string> =>
    (
      await prisma.photo.create({
        data: {
          clientId: randomUUID(),
          kind: 'ARTICLE_IMAGE',
          ownerType: 'ARTICLE',
          ownerId: articleId,
          storageKey: `articles/${articleId}/${randomUUID()}.jpg`,
          uploadedById: ownerId,
        },
      })
    ).id;

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    ownerId = (
      await seedUser(prisma, { username: 'chu', password: 'owner-password-1', role: 'OWNER' })
    ).id;
    await seedUser(prisma, { username: 'hoa', password: 'staff-password-1', role: 'STAFF' });
    await seedUser(prisma, { username: 'viet', password: 'writer-password-1', role: 'WRITER' });
    owner = await loginAgent(app, 'chu', 'owner-password-1');
    staff = await loginAgent(app, 'hoa', 'staff-password-1');
    writer = await loginAgent(app, 'viet', 'writer-password-1');
  });

  afterAll(async () => {
    await app.close();
  });

  it('saves a draft tab by tab', async () => {
    const created = (await create(writer, 'vi', { title: 'Thuê xe', slug: 'thue-xe' }).expect(201))
      .body as Article;
    expect(created.translations).toHaveLength(1);
    expect(tab(created, 'vi')).toMatchObject({ revision: 1, status: 'DRAFT', stale: false });
    expect(tab(created, 'vi')?.updatedBy.displayName).toBe('viet');

    const saved = await save(writer, created.id, 'en', null, {
      title: 'Rent',
      slug: 'rent',
    }).expect(200);
    expect((saved.body as Article).translations.map((t) => t.locale)).toEqual(['vi', 'en']);

    const read = (await writer.get(`/api/v1/articles/${created.id}`).expect(200)).body as Article;
    expect(read.translations.map((t) => [t.locale, t.status, t.revision])).toEqual([
      ['vi', 'DRAFT', 1],
      ['en', 'DRAFT', 1],
    ]);
    expect(tab(read, 'en')).toMatchObject({ title: 'Rent', slug: 'rent', live: null });
    const audit = await prisma.auditLog.findFirstOrThrow({
      where: {
        action: 'ARTICLE_DRAFT_SAVED',
        entityId: created.id,
        after: { path: ['locale'], equals: 'en' },
      },
    });
    expect(audit.after).toEqual({ locale: 'en', title: 'Rent', slug: 'rent', revision: 1 });
    expect(await prisma.auditLog.count({ where: { action: 'ARTICLE_CREATED' } })).toBeGreaterThan(
      0,
    );
  });

  it('refuses a save over a newer one', async () => {
    const created = (await create(owner, 'vi', { title: 'First' }).expect(201)).body as Article;
    await save(owner, created.id, 'vi', 1, { title: 'Mine' }).expect(200);
    const late = await save(writer, created.id, 'vi', 1, { title: 'Theirs' }).expect(409);
    expect((late.body as Problem).code).toBe('ARTICLE_CHANGED');
    const read = (await owner.get(`/api/v1/articles/${created.id}`).expect(200)).body as Article;
    expect(tab(read, 'vi')).toMatchObject({ title: 'Mine', revision: 2 });
    // A tab that was never saved takes only baseRevision null; a stale number on it is a conflict too.
    const never = await save(owner, created.id, 'fr', 3).expect(409);
    expect((never.body as Problem).code).toBe('ARTICLE_CHANGED');
    const again = await save(owner, created.id, 'vi', null).expect(409);
    expect((again.body as Problem).code).toBe('ARTICLE_CHANGED');
  });

  it('flags the other tabs when the Vietnamese one changes', async () => {
    const created = (await create(owner, 'vi', { title: 'V1' }).expect(201)).body as Article;
    await save(owner, created.id, 'en', null, { title: 'E1' }).expect(200);
    let article = (await save(owner, created.id, 'vi', 1, { title: 'V2' }).expect(200))
      .body as Article;
    expect(tab(article, 'en')?.stale).toBe(true);
    expect(tab(article, 'vi')?.stale).toBe(false);

    article = (await save(owner, created.id, 'en', 1, { title: 'E2' }).expect(200)).body as Article;
    expect(tab(article, 'en')?.stale).toBe(false);

    await save(owner, created.id, 'vi', 2, { title: 'V3' }).expect(200);
    await save(owner, created.id, 'ko', null, { title: 'K1' }).expect(200);
    await save(owner, created.id, 'vi', 3, { title: 'V4' }).expect(200);
    const refused = await writer
      .post(`/api/v1/articles/${created.id}/translations/en/dismiss-stale`)
      .set(csrf)
      .expect(403);
    expect((refused.body as Problem).code).toBe('FORBIDDEN');
    await staff
      .post(`/api/v1/articles/${created.id}/translations/en/dismiss-stale`)
      .set(csrf)
      .expect(403);

    article = (await owner.get(`/api/v1/articles/${created.id}`).expect(200)).body as Article;
    expect(tab(article, 'en')?.stale).toBe(true);
    const dismissed = await owner
      .post(`/api/v1/articles/${created.id}/translations/en/dismiss-stale`)
      .set(csrf)
      .expect(200);
    expect(tab(dismissed.body as Article, 'en')?.stale).toBe(false);
    expect(tab(dismissed.body as Article, 'ko')?.stale).toBe(true);
    expect(await prisma.auditLog.count({ where: { action: 'ARTICLE_STALE_DISMISSED' } })).toBe(1);
  });

  it('does not count a save with the same words as a change', async () => {
    const created = (await create(owner, 'vi', { title: 'Same', slug: 'same-words' }).expect(201))
      .body as Article;
    await save(owner, created.id, 'en', null, { title: 'En' }).expect(200);
    await save(owner, created.id, 'vi', 1, { title: 'Changed' }).expect(200);
    const row = () =>
      prisma.article.findUniqueOrThrow({
        where: { id: created.id },
        include: { translations: true },
      });
    const before = await row();
    expect(before.viRevision).toBe(2);
    // Same words in the Vietnamese tab: no new revision for it, none for the label.
    const same = (await save(owner, created.id, 'vi', 2, { title: 'Changed' }).expect(200))
      .body as Article;
    expect(tab(same, 'vi')?.revision).toBe(2);
    const after = await row();
    expect(after.viRevision).toBe(2);
    // The English tab was not saved since: still flagged.
    expect(tab(same, 'en')?.stale).toBe(true);
    // Saving the same English words does not bump its revision, but it marks the tab as seen.
    const seen = (await save(owner, created.id, 'en', 1, { title: 'En' }).expect(200))
      .body as Article;
    expect(tab(seen, 'en')).toMatchObject({ revision: 1, stale: false });
  });

  it('keeps slugs unique per language', async () => {
    const first = (await create(owner, 'en', { title: 'A', slug: 'same-slug' }).expect(201))
      .body as Article;
    const second = (await create(owner, 'vi', { title: 'B' }).expect(201)).body as Article;
    const taken = await save(owner, second.id, 'en', null, { slug: 'same-slug' }).expect(409);
    expect(taken.body).toMatchObject({
      code: 'CONFLICT_SLUG_TAKEN',
      errors: [{ field: 'slug' }],
    });
    await save(owner, second.id, 'ko', null, { slug: 'same-slug' }).expect(200);
    // The slug a tab has on the web counts too, even after its draft moved to another slug.
    await prisma.articleTranslation.update({
      where: { articleId_locale: { articleId: first.id, locale: 'en' } },
      data: { slug: 'moved-on', publishedSlug: 'live-slug' },
    });
    const live = await save(owner, second.id, 'en', null, { slug: 'live-slug' }).expect(409);
    expect((live.body as Problem).code).toBe('CONFLICT_SLUG_TAKEN');
    // The tab itself may keep its own slugs, and a tab without a slug never clashes.
    await save(owner, first.id, 'en', 1, { slug: 'live-slug' }).expect(200);
    await save(owner, second.id, 'ja', null, { slug: '' }).expect(200);
    const another = (await create(owner, 'vi', { title: 'C' }).expect(201)).body as Article;
    await save(owner, another.id, 'ja', null, { slug: '' }).expect(200);
    const stored = await prisma.articleTranslation.findMany({ where: { locale: 'ja' } });
    expect(stored.every((t) => t.slug === null)).toBe(true);
    const read = (await owner.get(`/api/v1/articles/${another.id}`).expect(200)).body as Article;
    expect(tab(read, 'ja')?.slug).toBe('');
  });

  it('turns two creates racing for one slug into one 409', async () => {
    const results = await Promise.all([
      create(owner, 'fr', { title: 'R1', slug: 'race-slug' }),
      create(owner, 'fr', { title: 'R2', slug: 'race-slug' }),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
  });

  it('refuses a body from outside the editor', async () => {
    const article = (await create(owner, 'vi', { title: 'Safe' }).expect(201)).body as Article;
    const link = {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              text: 'x',
              marks: [{ type: 'link', attrs: { href: 'javascript:alert(1)' } }],
            },
          ],
        },
      ],
    };
    const script = { type: 'doc', content: [{ type: 'script', content: [] }] };
    for (const body of [link, script]) {
      const res = await save(owner, article.id, 'vi', 1, { body }).expect(400);
      expect((res.body as Problem).code).toBe('VALIDATION_FAILED');
    }
    const other = (await create(owner, 'vi', { title: 'Other' }).expect(201)).body as Article;
    const foreign = await addPhoto(other.id);
    const image = (photoId: string) => ({
      type: 'doc',
      content: [{ type: 'image', attrs: { photoId, alt: '', caption: '' } }],
    });
    const refused = await save(owner, article.id, 'vi', 1, { body: image(foreign) }).expect(400);
    expect(refused.body).toMatchObject({
      code: 'VALIDATION_FAILED',
      errors: [{ field: 'body' }],
    });
    const unknown = await save(owner, article.id, 'vi', 1, { body: image('nope') }).expect(400);
    expect((unknown.body as Problem).errors?.[0]?.field).toBe('body');
    const own = await addPhoto(article.id);
    await save(owner, article.id, 'vi', 1, { body: image(own) }).expect(200);

    const text = '<script>alert(1)</script>';
    const saved = (await save(owner, article.id, 'vi', 2, { body: doc(text) }).expect(200))
      .body as Article;
    expect(tab(saved, 'vi')?.body).toEqual(doc(text));
    const unchanged = await prisma.articleTranslation.findFirstOrThrow({
      where: { articleId: article.id, locale: 'vi' },
    });
    expect(unchanged.revision).toBe(3);
  });

  it('answers 400, not 500, for a body nested thousands of levels deep', async () => {
    const article = (await create(owner, 'vi', { title: 'Deep' }).expect(201)).body as Article;
    let node = '{"type":"paragraph"}';
    for (let i = 0; i < 4000; i += 1) node = `{"type":"bulletList","content":[${node}]}`;
    const payload = `{"baseRevision":1,"title":"Deep","slug":"","description":"","body":{"type":"doc","content":[${node}]}}`;
    const res = await owner
      .put(`/api/v1/articles/${article.id}/translations/vi`)
      .set(csrf)
      .set('Content-Type', 'application/json')
      .send(payload)
      .expect(400);
    expect((res.body as Problem).code).toBe('VALIDATION_FAILED');
    const createRes = await owner
      .post('/api/v1/articles')
      .set(csrf)
      .set('Content-Type', 'application/json')
      .send(
        `{"kind":"GUIDE","locale":"vi","draft":{"title":"","slug":"","description":"","body":{"type":"doc","content":[${node}]}}}`,
      )
      .expect(400);
    expect((createRes.body as Problem).code).toBe('VALIDATION_FAILED');
  });

  it('lists articles newest edit first, and by kind', async () => {
    const older = (await create(owner, 'en', { title: 'Older' }).expect(201)).body as Article;
    const newer = (await create(owner, 'ko', { title: 'Newer' }).expect(201)).body as Article;
    await save(owner, older.id, 'vi', null, { title: 'Cũ nhất' }).expect(200);
    const res = await writer.get('/api/v1/articles').query({ kind: 'GUIDE' }).expect(200);
    const data = (res.body as { data: ArticleListItem[] }).data;
    expect(data[0]?.id).toBe(older.id);
    expect(data[0]?.title).toBe('Cũ nhất');
    const item = data.find((entry) => entry.id === newer.id);
    expect(item).toMatchObject({ title: 'Newer', tabs: [{ locale: 'ko', status: 'DRAFT' }] });
    const all = await writer.get('/api/v1/articles').expect(200);
    expect((all.body as { data: unknown[] }).data.length).toBe(data.length);
    await writer.get('/api/v1/articles').query({ kind: 'NEWS' }).expect(400);
    await staff.get('/api/v1/articles').expect(403);
    await staff.get(`/api/v1/articles/${older.id}`).expect(403);
    await writer.get('/api/v1/articles/nope').expect(404);
    await writer
      .put('/api/v1/articles/nope/translations/vi')
      .set(csrf)
      .send({
        baseRevision: null,
        ...draft(),
      })
      .expect(404);
    await staff
      .post('/api/v1/articles')
      .set(csrf)
      .send({ kind: 'GUIDE', locale: 'vi', draft: draft() })
      .expect(403);
  });

  it('lists the shop values', async () => {
    const model = await prisma.bikeModel.create({
      data: {
        name: 'Honda Vision',
        slug: 'honda-vision',
        type: 'SCOOTER',
        licenseClass: 'A1',
        dayVnd: 150_000,
        weekVnd: 900_000,
        monthVnd: 2_500_000,
        hourVnd: 30_000,
        depositVnd: 2_000_000,
      },
    });
    await prisma.bikeModel.create({
      data: {
        name: 'Retired',
        slug: 'retired',
        type: 'SCOOTER',
        licenseClass: 'A1',
        dayVnd: 1,
        weekVnd: 1,
        monthVnd: 1,
        hourVnd: 1,
        depositVnd: 1,
        isActive: false,
      },
    });
    const res = await writer.get('/api/v1/articles/shop-values').expect(200);
    const data = (res.body as { data: ShopValueChoice[] }).data;
    expect(data.find((c) => c.ref.key === 'MODEL_DAY')).toEqual({
      ref: { key: 'MODEL_DAY', modelId: model.id },
      value: { type: 'VND', amount: 150_000 },
      modelName: 'Honda Vision',
    });
    expect(data.filter((c) => c.ref.modelId !== null)).toHaveLength(5);
    expect(data.filter((c) => c.ref.modelId === null).map((c) => c.ref.key)).toEqual([
      'DELIVERY_FREE_DISTANCE',
      'DELIVERY_FEE_PER_KM',
    ]);
    await staff.get('/api/v1/articles/shop-values').expect(403);

    await prisma.shopSettings.update({
      where: { id: (await prisma.shopSettings.findFirstOrThrow()).id },
      data: {
        openingHours: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'].map((day) => ({
          day,
          closed: false,
          opensAt: '08:00',
          closesAt: '18:00',
        })),
      },
    });
    const withHours = (
      (await writer.get('/api/v1/articles/shop-values').expect(200)).body as {
        data: ShopValueChoice[];
      }
    ).data;
    expect(withHours.map((c) => c.ref.key)).toContain('OPENING_HOURS');
    expect(withHours).toHaveLength(8);
  });
});
