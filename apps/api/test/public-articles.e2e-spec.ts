import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { Article } from '@motorent/contracts/articles';
import { publicArticleEntrySchema, publicArticleSchema } from '@motorent/contracts/public-articles';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { PrismaService } from '../src/database/prisma.service';
import { createTestApp, csrf, loginAgent } from './support/http';
import { s3Env, TEST_PUBLIC_BUCKET } from './support/s3mock';
import { seedFleet } from './support/seed-fleet';
import { seedUser } from './support/seed-user';

const S3_BASE = 'http://s3.test';
const SITE_URL = 'http://127.0.0.1:3000';

type ListBody = { data: Record<string, unknown>[] };
type Agent = Awaited<ReturnType<typeof loginAgent>>;

function doc(text: string): unknown {
  return { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] };
}

const unique = (stem: string): string => `${stem}-${randomUUID().slice(0, 8)}`;

/**
 * The problem body without `instance`: that field echoes the request path, and an article id or a
 * base64 preview token in it can spell "zOD" by chance, which a leak check must not read as zod.
 */
function withoutInstance(body: unknown): string {
  return JSON.stringify({ ...(body as Record<string, unknown>), instance: undefined });
}

describe('Public articles (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let owner: Agent;
  let ownerId: string;

  const site = () => request(app.getHttpServer());

  /** A guide, filed under a topic so that it can be published. */
  const create = async (locale: string, over: Record<string, unknown> = {}): Promise<Article> => {
    const created = (
      await owner
        .post('/api/v1/articles')
        .set(csrf)
        .send({
          target: { kind: 'GUIDE' },
          locale,
          draft: {
            title: `Title ${locale}`,
            slug: unique(locale),
            description: `About ${locale}`,
            body: doc('Hello'),
            ...over,
          },
        })
        .expect(201)
    ).body as Article;
    await prisma.article.update({ where: { id: created.id }, data: { topic: 'ROAD_TRIPS' } });
    return created;
  };

  const revisionOf = (article: Article, locale: string): number =>
    article.translations.find((t) => t.locale === locale)?.revision ?? 0;

  const save = async (
    article: Article,
    locale: string,
    over: Record<string, unknown>,
  ): Promise<Article> => {
    const tab = article.translations.find((t) => t.locale === locale);
    return (
      await owner
        .put(`/api/v1/articles/${article.id}/translations/${locale}`)
        .set(csrf)
        .send({
          baseRevision: tab?.revision ?? null,
          title: tab?.title ?? `Title ${locale}`,
          slug: tab?.slug ?? unique(locale),
          description: tab?.description ?? 'About',
          body: tab?.body ?? doc('Hello'),
          ...over,
        })
        .expect(200)
    ).body as Article;
  };

  const publish = async (article: Article, locale: string): Promise<Article> =>
    (
      await owner
        .post(`/api/v1/articles/${article.id}/translations/${locale}/publish`)
        .set(csrf)
        .send({ revision: revisionOf(article, locale) })
        .expect(200)
    ).body as Article;

  const unpublish = async (article: Article, locale: string): Promise<void> => {
    await owner
      .post(`/api/v1/articles/${article.id}/translations/${locale}/unpublish`)
      .set(csrf)
      .expect(200);
  };

  const list = async (): Promise<Record<string, unknown>[]> =>
    ((await site().get('/api/v1/public/articles').expect(200)).body as ListBody).data;

  const mine = (entries: Record<string, unknown>[], article: Article) =>
    entries.filter((entry) => entry.id === article.id);

  const photoOf = (articleId: string, hidden = false) =>
    prisma.photo.create({
      data: {
        clientId: randomUUID(),
        kind: 'ARTICLE_IMAGE',
        ownerType: 'ARTICLE',
        ownerId: articleId,
        storageKey: `articles/${articleId}/${randomUUID()}.jpg`,
        uploadedById: ownerId,
        width: 800,
        height: 600,
        hidden,
      },
    });

  const image = (photoId: string) => ({
    type: 'image',
    attrs: { photoId, alt: 'A bike', caption: '' },
  });

  const imagesDoc = (...photoIds: string[]) => ({ type: 'doc', content: photoIds.map(image) });

  const coverOf = (photo: { storageKey: string }) => ({
    url: `${S3_BASE}/${TEST_PUBLIC_BUCKET}/${photo.storageKey}`,
    width: 800,
    height: 600,
  });

  const listedCover = async (article: Article): Promise<unknown> =>
    mine(await list(), article)[0]?.cover;

  const previewOf = async (article: Article, locale: string) => {
    const issued = (
      await owner
        .post(`/api/v1/articles/${article.id}/translations/${locale}/preview`)
        .set(csrf)
        .expect(200)
    ).body as { url: string };
    const token = new URL(issued.url).searchParams.get('token') ?? '';
    const res = await site()
      .get(`/api/v1/public/article-previews/${encodeURIComponent(token)}`)
      .expect(200);
    return publicArticleSchema.parse(res.body);
  };

  beforeAll(async () => {
    Object.assign(process.env, s3Env(S3_BASE));
    app = await createTestApp();
    app.get(ConfigService).set('SITE_URL', SITE_URL);
    prisma = app.get(PrismaService);
    ownerId = (
      await seedUser(prisma, { username: 'chu', password: 'owner-password-1', role: 'OWNER' })
    ).id;
    owner = await loginAgent(app, 'chu', 'owner-password-1');
  });

  afterAll(async () => {
    await app.close();
  });

  /** A tab of a page or model description, which has no slug of its own. */
  const createFor = async (
    target: Record<string, unknown>,
    over: Record<string, unknown> = {},
  ): Promise<Article> =>
    (
      await owner
        .post('/api/v1/articles')
        .set(csrf)
        .send({
          target,
          locale: 'en',
          draft: { title: '', slug: '', description: 'About it', body: doc('Hello'), ...over },
        })
        .expect(201)
    ).body as Article;

  it('publishes a page without a slug', async () => {
    const page = await createFor({ kind: 'PAGE', page: 'ABOUT' }, { title: 'About us' });
    await publish(page, 'en');
    const entry = mine(await list(), page)[0];
    expect(publicArticleEntrySchema.parse(entry)).toMatchObject({
      kind: 'PAGE',
      page: 'ABOUT',
      slug: '',
      modelSlug: null,
      formerSlugs: [],
      alternates: { en: '' },
    });
    const full = await site().get(`/api/v1/public/articles/${page.id}/en`).expect(200);
    expect(publicArticleSchema.parse(full.body)).toMatchObject({ page: 'ABOUT', slug: '' });
    const stored = await prisma.articleTranslation.findFirstOrThrow({
      where: { articleId: page.id, locale: 'en' },
    });
    expect(stored.publishedSlug).toBeNull();
    const version = await prisma.articleVersion.findFirstOrThrow({ where: { articleId: page.id } });
    expect(version.slug).toBe('');
    const guides = (await site().get('/api/v1/public/articles?kind=GUIDE').expect(200))
      .body as ListBody;
    expect(guides.data.some((item) => item.id === page.id)).toBe(false);
  });

  it("publishes a model description and follows the model's slug", async () => {
    const fleet = await seedFleet(prisma, [`43B1-${randomUUID().slice(0, 3)}.01`.toUpperCase()]);
    const model = await prisma.bikeModel.findUniqueOrThrow({ where: { id: fleet.bikeModelId } });
    const article = await createFor({ kind: 'MODEL', modelId: model.id });
    await publish(article, 'en');
    expect(mine(await list(), article)[0]).toMatchObject({
      kind: 'MODEL',
      page: null,
      modelSlug: model.slug,
      slug: '',
      title: '',
    });

    const renamed = unique('renamed');
    await prisma.bikeModel.update({ where: { id: model.id }, data: { slug: renamed } });
    expect(mine(await list(), article)[0]).toMatchObject({ modelSlug: renamed });
    const full = await site().get(`/api/v1/public/articles/${article.id}/en`).expect(200);
    expect(publicArticleSchema.parse(full.body)).toMatchObject({ modelSlug: renamed });

    await prisma.bikeModel.update({ where: { id: model.id }, data: { isActive: false } });
    expect(mine(await list(), article)).toEqual([]);
    const models = (await site().get('/api/v1/public/articles?kind=MODEL').expect(200))
      .body as ListBody;
    expect(mine(models.data, article)).toEqual([]);
    await site().get(`/api/v1/public/articles/${article.id}/en`).expect(404);
  });

  it('hides a model description while the model has no bike in use', async () => {
    const model = await prisma.bikeModel.create({
      data: {
        name: 'Bare',
        slug: unique('bare'),
        type: 'SCOOTER',
        licenseClass: 'A1',
        dayVnd: 1,
        weekVnd: 1,
        monthVnd: 1,
        hourVnd: 1,
        depositVnd: 1,
      },
    });
    const article = await createFor({ kind: 'MODEL', modelId: model.id });
    await publish(article, 'en');
    expect(mine(await list(), article)).toEqual([]);
    await site().get(`/api/v1/public/articles/${article.id}/en`).expect(404);
  });

  it('asks a FAQ for a question', async () => {
    const faq = await createFor({ kind: 'PAGE', page: 'FAQ' }, { title: 'FAQ' });
    const res = await owner
      .post(`/api/v1/articles/${faq.id}/translations/en/publish`)
      .set(csrf)
      .send({ revision: revisionOf(faq, 'en') })
      .expect(422);
    expect(res.body).toMatchObject({
      code: 'ARTICLE_NOT_PUBLISHABLE',
      errors: [{ field: 'body', message: 'QUESTION_REQUIRED' }],
    });
    const asked = await save(faq, 'en', {
      slug: '',
      body: {
        type: 'doc',
        content: [
          { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Why?' }] },
        ],
      },
    });
    await publish(asked, 'en');
  });

  it('previews a page without a slug', async () => {
    const page = await createFor({ kind: 'PAGE', page: 'TERMS' }, { title: 'Terms' });
    const issued = (
      await owner.post(`/api/v1/articles/${page.id}/translations/en/preview`).set(csrf).expect(200)
    ).body as { url: string };
    const token = new URL(issued.url).searchParams.get('token') ?? '';
    const res = await site()
      .get(`/api/v1/public/article-previews/${encodeURIComponent(token)}`)
      .expect(200);
    expect(publicArticleSchema.parse(res.body)).toMatchObject({
      page: 'TERMS',
      modelSlug: null,
      slug: '',
      preview: true,
    });
  });

  it('lists only what is live, with alternates', async () => {
    const article = await create('en', { title: 'Rent a bike' });
    const both = (
      await owner
        .put(`/api/v1/articles/${article.id}/translations/ko`)
        .set(csrf)
        .send({
          baseRevision: null,
          title: 'Korean draft',
          slug: unique('ko'),
          description: 'x',
          body: doc('x'),
        })
        .expect(200)
    ).body as Article;
    const published = await publish(both, 'en');
    const liveSlug = published.translations.find((t) => t.locale === 'en')?.slug;

    const res = await site().get('/api/v1/public/articles?kind=GUIDE').expect(200);
    expect(res.headers['cache-control']).toBe('public, max-age=15');
    const entries = mine((res.body as ListBody).data, article);
    expect(entries).toHaveLength(1);
    expect(publicArticleEntrySchema.parse(entries[0])).toMatchObject({
      locale: 'en',
      slug: liveSlug,
      title: 'Rent a bike',
      formerSlugs: [],
      alternates: { en: liveSlug },
    });

    await unpublish(published, 'en');
    expect(mine(await list(), article)).toEqual([]);
  });

  it('answers 400 for an unknown kind and lists every kind when none is given', async () => {
    await site().get('/api/v1/public/articles?kind=NEWS').expect(400);
    await site().get('/api/v1/public/articles').expect(200);
  });

  it('serves the live version, not the draft', async () => {
    const article = await create('en', { title: 'Old title' });
    const published = await publish(article, 'en');
    await save(published, 'en', { title: 'New draft title' });

    const res = await site().get(`/api/v1/public/articles/${article.id}/en`).expect(200);
    expect(res.headers['cache-control']).toBe('public, max-age=15');
    const body = publicArticleSchema.parse(res.body);
    expect(body.title).toBe('Old title');
    expect(body.preview).toBe(false);
    const entry = mine(await list(), article)[0];
    expect(entry?.title).toBe('Old title');
  });

  it('answers 404 for what is not on the web or not an address', async () => {
    const article = await create('en');
    await site().get(`/api/v1/public/articles/${article.id}/en`).expect(404);
    await site().get(`/api/v1/public/articles/${article.id}/ko`).expect(404);
    await site().get(`/api/v1/public/articles/${article.id}/xx`).expect(404);
    await site()
      .get(`/api/v1/public/articles/${'a'.repeat(100)}/en`)
      .expect(404);
    await site().get('/api/v1/public/articles/nope/en').expect(404);
    const published = await publish(article, 'en');
    await site().get(`/api/v1/public/articles/${article.id}/en`).expect(200);
    await unpublish(published, 'en');
    await site().get(`/api/v1/public/articles/${article.id}/en`).expect(404);
  });

  it('fills shop values when read', async () => {
    const model = await prisma.bikeModel.create({
      data: {
        name: 'Public Evo',
        slug: unique('public-evo'),
        type: 'SCOOTER',
        licenseClass: 'A1',
        dayVnd: 100_000,
        weekVnd: 600_000,
        monthVnd: 2_000_000,
        hourVnd: 20_000,
        depositVnd: 1_000_000,
      },
    });
    const ref = { key: 'MODEL_DAY', modelId: model.id };
    const body = {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [
            { type: 'text', text: 'From ' },
            { type: 'shopValue', attrs: ref },
          ],
        },
      ],
    };
    const article = await create('en', { body });
    await publish(article, 'en');
    const id = `MODEL_DAY:${model.id}`;

    const first = publicArticleSchema.parse(
      (await site().get(`/api/v1/public/articles/${article.id}/en`).expect(200)).body,
    );
    expect(first.shopValues[id]).toEqual({ type: 'VND', amount: 100_000 });

    await prisma.bikeModel.update({ where: { id: model.id }, data: { dayVnd: 130_000 } });
    const second = publicArticleSchema.parse(
      (await site().get(`/api/v1/public/articles/${article.id}/en`).expect(200)).body,
    );
    expect(second.shopValues[id]).toEqual({ type: 'VND', amount: 130_000 });

    await prisma.bikeModel.update({ where: { id: model.id }, data: { isActive: false } });
    const third = publicArticleSchema.parse(
      (await site().get(`/api/v1/public/articles/${article.id}/en`).expect(200)).body,
    );
    expect(third.shopValues[id]).toBeNull();
  });

  const setGuide = async (article: Article, details: Record<string, unknown>): Promise<void> => {
    await owner.put(`/api/v1/articles/${article.id}/guide`).set(csrf).send(details).expect(200);
  };

  const fullOf = async (article: Article, locale: string) =>
    publicArticleSchema.parse(
      (await site().get(`/api/v1/public/articles/${article.id}/${locale}`).expect(200)).body,
    );

  it('gives a guide its topic, author, first day on the web and reading time', async () => {
    const long = Array.from({ length: 401 }, () => 'ride').join(' ');
    const article = await create('en', { body: doc(long) });
    await setGuide(article, { topic: 'RENTING_RIDING', authorName: 'Test Writer' });
    const first = await publish(article, 'en');
    const listed = publicArticleEntrySchema.parse(mine(await list(), article)[0]);
    expect(listed).toMatchObject({
      topic: 'RENTING_RIDING',
      authorName: 'Test Writer',
      firstPublishedAt: listed.publishedAt,
      readingMinutes: 3,
    });

    // Moving the address too: the first day still counts the version under the old one.
    const moved = await save(first, 'en', { slug: unique('moved'), body: doc('Short now') });
    await publish(moved, 'en');
    const again = publicArticleEntrySchema.parse(mine(await list(), article)[0]);
    expect(again.firstPublishedAt).toBe(listed.firstPublishedAt);
    expect(Date.parse(again.publishedAt)).toBeGreaterThan(Date.parse(listed.publishedAt));
    expect(again.readingMinutes).toBe(1);
    expect(await fullOf(article, 'en')).toMatchObject({
      topic: 'RENTING_RIDING',
      authorName: 'Test Writer',
      firstPublishedAt: listed.firstPublishedAt,
      readingMinutes: 1,
    });

    // The topic and author show at once, without publishing again.
    await setGuide(article, { topic: 'ROAD_TRIPS', authorName: '' });
    expect(mine(await list(), article)[0]).toMatchObject({ topic: 'ROAD_TRIPS', authorName: '' });
  });

  it('keeps the first day of each language apart', async () => {
    const article = await create('en');
    await setGuide(article, { topic: 'ROAD_TRIPS', authorName: '' });
    await publish(article, 'en');
    const second = await save(article, 'ko', {});
    await publish(second, 'ko');
    const entries = mine(await list(), article).map((entry) =>
      publicArticleEntrySchema.parse(entry),
    );
    expect(entries).toHaveLength(2);
    for (const entry of entries) expect(entry.firstPublishedAt).toBe(entry.publishedAt);
  });

  it('gives a page no topic, author or reading time', async () => {
    const page = await createFor({ kind: 'PAGE', page: 'CONTACT' }, { title: 'Contact' });
    await publish(page, 'en');
    const listed = publicArticleEntrySchema.parse(mine(await list(), page)[0]);
    const none = { topic: null, authorName: '', readingMinutes: null };
    expect(listed).toMatchObject({ ...none, firstPublishedAt: listed.publishedAt });
    expect(await fullOf(page, 'en')).toMatchObject(none);
  });

  it('previews the topic and author of a guide, and its first day once it has one', async () => {
    const article = await create('en');
    await setGuide(article, { topic: 'FOOD_OUT', authorName: 'Test Writer' });
    expect(await previewOf(article, 'en')).toMatchObject({
      topic: 'FOOD_OUT',
      authorName: 'Test Writer',
      firstPublishedAt: null,
      readingMinutes: 1,
    });
    await publish(article, 'en');
    const live = await fullOf(article, 'en');
    expect(await previewOf(article, 'en')).toMatchObject({
      firstPublishedAt: live.publishedAt,
    });
  });

  it('keeps former slugs for redirects', async () => {
    const x = unique('x');
    const y = unique('y');
    const article = await create('en', { slug: x });
    const first = await publish(article, 'en');
    const moved = await save(first, 'en', { slug: y });
    await publish(moved, 'en');

    const entry = mine(await list(), article)[0];
    expect(entry).toMatchObject({ slug: y, formerSlugs: [x] });
    const detail = await site().get(`/api/v1/public/articles/${article.id}/en`).expect(200);
    expect(publicArticleSchema.parse(detail.body).formerSlugs).toEqual([x]);

    // Another article takes x on the web: it is no longer a former slug of this one.
    const other = await create('en', { slug: x });
    await publish(other, 'en');
    expect(mine(await list(), article)[0]?.formerSlugs).toEqual([]);
    const again = await site().get(`/api/v1/public/articles/${article.id}/en`).expect(200);
    expect(publicArticleSchema.parse(again.body).formerSlugs).toEqual([]);
  });

  it('serves photos that belong, are not hidden and are in the body', async () => {
    const article = await create('en');
    const shown = await photoOf(article.id);
    const hidden = await photoOf(article.id, true);
    const stranger = await photoOf((await create('en')).id);
    const withPhoto = await save(article, 'en', {
      body: { type: 'doc', content: [image(shown.id)] },
    });
    const published = await publish(withPhoto, 'en');
    // After publishing, one photo is hidden and the live body still names it.
    await prisma.photo.update({ where: { id: shown.id }, data: { hidden: true } });
    let res = await site().get(`/api/v1/public/articles/${article.id}/en`).expect(200);
    expect(publicArticleSchema.parse(res.body).photos).toEqual({});
    await prisma.photo.update({ where: { id: shown.id }, data: { hidden: false } });
    res = await site().get(`/api/v1/public/articles/${article.id}/en`).expect(200);
    const photos = publicArticleSchema.parse(res.body).photos;
    expect(Object.keys(photos)).toEqual([shown.id]);
    expect(photos[shown.id]).toEqual({
      url: `${S3_BASE}/${TEST_PUBLIC_BUCKET}/${shown.storageKey}`,
      width: 800,
      height: 600,
    });
    expect(photos[hidden.id]).toBeUndefined();
    expect(photos[stranger.id]).toBeUndefined();
    await unpublish(published, 'en');
  });

  it("a guide's cover is the first image of its body, with its size", async () => {
    const article = await create('en');
    // Created in the opposite order to the body's: reading order decides, not the database's.
    const second = await photoOf(article.id);
    const first = await photoOf(article.id);
    const saved = await save(article, 'en', { body: imagesDoc(first.id, second.id) });
    await publish(saved, 'en');
    expect(await listedCover(article)).toEqual(coverOf(first));
  });

  it('a hidden first image gives way to the next one', async () => {
    const article = await create('en');
    const first = await photoOf(article.id);
    const next = await photoOf(article.id);
    const saved = await save(article, 'en', { body: imagesDoc(first.id, next.id) });
    await publish(saved, 'en');
    await prisma.photo.update({ where: { id: first.id }, data: { hidden: true } });
    expect(await listedCover(article)).toEqual(coverOf(next));
    const full = await site().get(`/api/v1/public/articles/${article.id}/en`).expect(200);
    expect(publicArticleSchema.parse(full.body).cover).toEqual(coverOf(next));
    await prisma.photo.update({ where: { id: next.id }, data: { hidden: true } });
    expect(await listedCover(article)).toBeNull();
  });

  it("never takes another article's photo as a cover", async () => {
    const article = await create('en');
    const own = await photoOf(article.id);
    const stranger = await photoOf((await create('en')).id);
    const saved = await save(article, 'en', { body: imagesDoc(own.id) });
    await publish(saved, 'en');
    // The api refuses such a body on save, so it is written straight into the live version.
    const tab = await prisma.articleTranslation.findFirstOrThrow({
      where: { articleId: article.id, locale: 'en' },
    });
    await prisma.articleVersion.update({
      where: { id: tab.publishedVersionId ?? '' },
      data: { body: imagesDoc(stranger.id, own.id) },
    });
    expect(await listedCover(article)).toEqual(coverOf(own));
    const full = await site().get(`/api/v1/public/articles/${article.id}/en`).expect(200);
    expect(publicArticleSchema.parse(full.body).cover).toEqual(coverOf(own));
  });

  it('a guide without an image, a page and a model description have cover null', async () => {
    const guide = await create('en');
    await publish(guide, 'en');

    const page = await createFor({ kind: 'PAGE', page: 'PRIVACY' }, { title: 'Privacy' });
    const pagePhoto = await photoOf(page.id);
    await publish(await save(page, 'en', { slug: '', body: imagesDoc(pagePhoto.id) }), 'en');

    const fleet = await seedFleet(prisma, [`43B1-${randomUUID().slice(0, 3)}.02`.toUpperCase()]);
    const described = await createFor({ kind: 'MODEL', modelId: fleet.bikeModelId });
    const modelPhoto = await photoOf(described.id);
    await publish(await save(described, 'en', { slug: '', body: imagesDoc(modelPhoto.id) }), 'en');

    for (const article of [guide, page, described]) {
      expect(await listedCover(article)).toBeNull();
      const full = await site().get(`/api/v1/public/articles/${article.id}/en`).expect(200);
      expect(publicArticleSchema.parse(full.body).cover).toBeNull();
    }
  });

  it('get and preview carry the same cover as the list', async () => {
    const article = await create('en');
    const live = await photoOf(article.id);
    const published = await publish(await save(article, 'en', { body: imagesDoc(live.id) }), 'en');
    const full = await site().get(`/api/v1/public/articles/${article.id}/en`).expect(200);
    expect(publicArticleSchema.parse(full.body).cover).toEqual(coverOf(live));
    expect((await previewOf(article, 'en')).cover).toEqual(coverOf(live));
    expect(await listedCover(article)).toEqual(coverOf(live));

    // The preview shows the draft's cover, the list keeps the live one.
    const draft = await photoOf(article.id);
    await save(published, 'en', { body: imagesDoc(draft.id) });
    expect((await previewOf(article, 'en')).cover).toEqual(coverOf(draft));
    expect(await listedCover(article)).toEqual(coverOf(live));
  });

  it('lists a guide whose stored body is invalid, without a cover', async () => {
    const article = await create('en');
    await publish(article, 'en');
    const tab = await prisma.articleTranslation.findFirstOrThrow({
      where: { articleId: article.id, locale: 'en' },
    });
    await prisma.articleVersion.update({
      where: { id: tab.publishedVersionId ?? '' },
      data: { body: { type: 'doc', content: [{ type: 'codeBlock' }] } },
    });
    expect(mine(await list(), article)[0]).toMatchObject({ cover: null });
    await unpublish(article, 'en');
  });

  it('reads all covers in one photo query, and none when no guide is listed', async () => {
    for (let i = 0; i < 2; i += 1) {
      const article = await create('en');
      const photo = await photoOf(article.id);
      await publish(await save(article, 'en', { body: imagesDoc(photo.id) }), 'en');
    }
    const photos = jest.spyOn(prisma.photo, 'findMany');
    const versions = jest.spyOn(prisma.articleVersion, 'findMany');
    const histories = jest.spyOn(prisma.articleVersion, 'groupBy');
    try {
      await site().get('/api/v1/public/articles').expect(200);
      expect(photos).toHaveBeenCalledTimes(1);
      // One read for the former slugs and first days, one for the guides' bodies.
      expect(histories).toHaveBeenCalledTimes(1);
      expect(versions).toHaveBeenCalledTimes(1);
      histories.mockClear();
      photos.mockClear();
      versions.mockClear();
      await site().get('/api/v1/public/articles?kind=PAGE').expect(200);
      expect(photos).not.toHaveBeenCalled();
      expect(histories).toHaveBeenCalledTimes(1);
      expect(versions).not.toHaveBeenCalled();
    } finally {
      photos.mockRestore();
      versions.mockRestore();
      histories.mockRestore();
    }
  });

  it('previews the draft with a signed token only', async () => {
    const article = await create('en', { title: 'Live title' });
    const published = await publish(article, 'en');
    const edited = await save(published, 'en', { title: 'Draft title' });

    const issued = (
      await owner
        .post(`/api/v1/articles/${article.id}/translations/en/preview`)
        .set(csrf)
        .expect(200)
    ).body as { url: string };
    const token = new URL(issued.url).searchParams.get('token') ?? '';
    expect(token).not.toBe('');

    const res = await site()
      .get(`/api/v1/public/article-previews/${encodeURIComponent(token)}`)
      .expect(200);
    expect(res.headers['cache-control']).toBe('no-store');
    const body = publicArticleSchema.parse(res.body);
    expect(body).toMatchObject({
      title: 'Draft title',
      preview: true,
      formerSlugs: [],
      id: article.id,
      locale: 'en',
    });
    expect(body.publishedAt).toBe(edited.translations.find((t) => t.locale === 'en')?.updatedAt);

    const [payload = '', signature = ''] = token.split('.');
    const forged = Buffer.from(
      JSON.stringify({ articleId: article.id, locale: 'ko', exp: Date.now() + 60_000 }),
    ).toString('base64url');
    await site().get(`/api/v1/public/article-previews/${forged}.${signature}`).expect(404);
    await site()
      .get(`/api/v1/public/article-previews/${payload}.${'A'.repeat(43)}`)
      .expect(404);
    await site().get('/api/v1/public/article-previews/garbage').expect(404);
  });

  it('answers 404 to a preview of an article or tab that is gone', async () => {
    const article = await create('en');
    const issued = (
      await owner
        .post(`/api/v1/articles/${article.id}/translations/en/preview`)
        .set(csrf)
        .expect(200)
    ).body as { url: string };
    const token = new URL(issued.url).searchParams.get('token') ?? '';
    await site()
      .get(`/api/v1/public/article-previews/${encodeURIComponent(token)}`)
      .expect(200);
    await prisma.articleTranslation.deleteMany({ where: { articleId: article.id } });
    await site()
      .get(`/api/v1/public/article-previews/${encodeURIComponent(token)}`)
      .expect(404);
  });

  it('answers 500 INTERNAL_ERROR, not a validation dump, for a stored body that is invalid', async () => {
    const bad = { type: 'doc', content: [{ type: 'codeBlock' }] };
    const article = await create('en');
    const published = await publish(article, 'en');
    const tab = await prisma.articleTranslation.findFirstOrThrow({
      where: { articleId: article.id, locale: 'en' },
    });
    await prisma.articleVersion.update({
      where: { id: tab.publishedVersionId ?? '' },
      data: { body: bad },
    });
    await prisma.articleTranslation.update({ where: { id: tab.id }, data: { body: bad } });

    const live = await site().get(`/api/v1/public/articles/${article.id}/en`).expect(500);
    expect((live.body as { code: string }).code).toBe('INTERNAL_ERROR');
    expect(withoutInstance(live.body)).not.toMatch(/zod|invalid_|codeBlock/i);

    const issued = (
      await owner
        .post(`/api/v1/articles/${published.id}/translations/en/preview`)
        .set(csrf)
        .expect(200)
    ).body as { url: string };
    const token = new URL(issued.url).searchParams.get('token') ?? '';
    const preview = await site()
      .get(`/api/v1/public/article-previews/${encodeURIComponent(token)}`)
      .expect(500);
    expect((preview.body as { code: string }).code).toBe('INTERNAL_ERROR');
    expect(withoutInstance(preview.body)).not.toMatch(/zod|invalid_|codeBlock/i);
    // Take it off the web directly: the article read of the CMS shares the same body parse.
    await prisma.articleTranslation.update({
      where: { id: tab.id },
      data: { publishedVersionId: null, publishedSlug: null, publishedRevision: null },
    });
  });

  it('never shows a private field', async () => {
    const article = await create('en');
    const published = await publish(article, 'en');
    await save(published, 'en', { title: 'Edited' });
    const issued = (
      await owner
        .post(`/api/v1/articles/${article.id}/translations/en/preview`)
        .set(csrf)
        .expect(200)
    ).body as { url: string };
    const token = new URL(issued.url).searchParams.get('token') ?? '';

    const entryKeys = Object.keys(publicArticleEntrySchema.shape).sort();
    const articleKeys = Object.keys(publicArticleSchema.shape).sort();
    const entry = mine(await list(), article)[0] ?? {};
    expect(Object.keys(entry).sort()).toEqual(entryKeys);
    const live = (await site().get(`/api/v1/public/articles/${article.id}/en`).expect(200))
      .body as Record<string, unknown>;
    expect(Object.keys(live).sort()).toEqual(articleKeys);
    const preview = (
      await site()
        .get(`/api/v1/public/article-previews/${encodeURIComponent(token)}`)
        .expect(200)
    ).body as Record<string, unknown>;
    expect(Object.keys(preview).sort()).toEqual(articleKeys);
    for (const text of [JSON.stringify(entry), JSON.stringify(live), JSON.stringify(preview)]) {
      expect(text).not.toContain(ownerId);
    }
  });
});
