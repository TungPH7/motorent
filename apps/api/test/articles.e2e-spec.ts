import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type {
  Article,
  ArticleListItem,
  ArticleTargets,
  ArticleVersion,
} from '@motorent/contracts/articles';
import type { ShopValueChoice } from '@motorent/contracts/shop-values';
import { randomUUID } from 'node:crypto';
import { PREVIEW_TOKEN_TTL_MS, SITE_PAGES } from '@motorent/contracts/articles';
import { PrismaService } from '../src/database/prisma.service';
import { createTestApp, csrf, loginAgent } from './support/http';
import { verifyPreviewToken } from '../src/modules/articles/preview-token';
import {
  isArticleTargetViolation,
  isSlugViolation,
  isUniqueViolation,
} from '../src/common/errors/http-errors';
import request from 'supertest';
import { seedUser } from './support/seed-user';

/** The site address with a trailing slash, which the preview link drops. */
const SITE_URL = 'http://127.0.0.1:3000/';

type Agent = Awaited<ReturnType<typeof loginAgent>>;
type Problem = { code: string; errors?: { field?: string; message: string }[] };

function doc(text: string): unknown {
  return { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] };
}

/** The saved words of a tab, to save again with a change. */
function draftOf(article: Article, locale = 'vi'): Record<string, unknown> {
  const found = article.translations.find((t) => t.locale === locale);
  return {
    title: found?.title ?? '',
    slug: found?.slug ?? '',
    description: found?.description ?? '',
    body: found?.body ?? doc(''),
  };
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
  let config: ConfigService;
  let ownerId: string;

  const create = (agent: Agent, locale: string, over: Record<string, unknown> = {}) =>
    agent
      .post('/api/v1/articles')
      .set(csrf)
      .send({ target: { kind: 'GUIDE' }, locale, draft: draft(over) });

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

  const publish = (agent: Agent, id: string, locale: string, revision: number) =>
    agent
      .post(`/api/v1/articles/${id}/translations/${locale}/publish`)
      .set(csrf)
      .send({ revision });

  /** Files a guide under a topic, which publishing asks for. */
  const file = async (id: string): Promise<void> => {
    await prisma.article.update({ where: { id }, data: { topic: 'ROAD_TRIPS' } });
  };

  /** A vi tab that is ready to publish. */
  const ready = async (over: Record<string, unknown> = {}): Promise<Article> => {
    const created = (
      await create(owner, 'vi', {
        title: 'Ready',
        slug: `ready-${randomUUID().slice(0, 8)}`,
        description: 'About it',
        ...over,
      }).expect(201)
    ).body as Article;
    await file(created.id);
    return created;
  };

  const problems = (res: { body: unknown }): string[] =>
    ((res.body as Problem).errors ?? []).map((e) => `${e.field ?? ''}:${e.message}`).sort();

  const modelData = (name: string, isActive: boolean) => ({
    name,
    slug: name.toLowerCase().replace(/\s+/g, '-'),
    type: 'SCOOTER' as const,
    licenseClass: 'A1' as const,
    dayVnd: 100_000,
    weekVnd: 600_000,
    monthVnd: 2_000_000,
    hourVnd: 20_000,
    depositVnd: 1_000_000,
    isActive,
  });

  beforeAll(async () => {
    app = await createTestApp();
    config = app.get(ConfigService);
    config.set('SITE_URL', SITE_URL);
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

  it('keeps a back translation beside the Korean draft', async () => {
    const created = (
      await create(writer, 'vi', { title: 'Thuê xe', slug: 'thue-xe-bt' }).expect(201)
    ).body as Article;
    const first = (
      await save(writer, created.id, 'ko', null, {
        title: '렌트',
        slug: 'rent-ko-bt',
        backTranslation: 'Thuê xe',
      }).expect(200)
    ).body as Article;
    expect(tab(first, 'ko')).toMatchObject({
      revision: 1,
      backTranslation: 'Thuê xe',
      backTranslationRevision: 1,
    });
    expect(tab(first, 'vi')).toMatchObject({
      backTranslation: null,
      backTranslationRevision: null,
    });
    const audit = await prisma.auditLog.findFirstOrThrow({
      where: {
        action: 'ARTICLE_DRAFT_SAVED',
        entityId: created.id,
        after: { path: ['locale'], equals: 'ko' },
      },
    });
    expect(JSON.stringify(audit.after)).not.toContain('Thuê xe');

    // No field: the text stays, the revision moves on.
    const kept = (
      await save(writer, created.id, 'ko', 1, { title: '렌트 2', slug: 'rent-ko-bt' }).expect(200)
    ).body as Article;
    expect(tab(kept, 'ko')).toMatchObject({
      revision: 2,
      backTranslation: 'Thuê xe',
      backTranslationRevision: 1,
    });
    const read = (await writer.get(`/api/v1/articles/${created.id}`).expect(200)).body as Article;
    expect(tab(read, 'ko')).toMatchObject({
      backTranslation: 'Thuê xe',
      backTranslationRevision: 1,
    });

    // A new string with the draft unchanged moves in place, at the current revision.
    const set = (
      await save(writer, created.id, 'ko', 2, {
        title: '렌트 2',
        slug: 'rent-ko-bt',
        backTranslation: 'Thuê xe máy',
      }).expect(200)
    ).body as Article;
    expect(tab(set, 'ko')).toMatchObject({
      revision: 2,
      backTranslation: 'Thuê xe máy',
      backTranslationRevision: 2,
    });

    // null clears both.
    const cleared = (
      await save(writer, created.id, 'ko', 2, {
        title: '렌트 2',
        slug: 'rent-ko-bt',
        backTranslation: null,
      }).expect(200)
    ).body as Article;
    expect(tab(cleared, 'ko')).toMatchObject({
      backTranslation: null,
      backTranslationRevision: null,
    });

    // English has none.
    const refused = await save(writer, created.id, 'en', null, {
      title: 'Rent',
      slug: 'rent-en-bt',
      backTranslation: 'Thuê xe',
    }).expect(400);
    expect(problems(refused)).toEqual(['backTranslation:articleBackTranslationNotAllowed']);
    await save(writer, created.id, 'en', null, {
      title: 'Rent',
      slug: 'rent-en-bt',
      backTranslation: null,
    }).expect(400);
  });

  it('lets a new guide start with a back translation', async () => {
    const made = (
      await create(writer, 'zh', {
        title: '租车',
        slug: 'rent-zh-bt',
        backTranslation: 'Thuê',
      }).expect(201)
    ).body as Article;
    expect(tab(made, 'zh')).toMatchObject({ backTranslation: 'Thuê', backTranslationRevision: 1 });
    await create(writer, 'vi', { backTranslation: 'x' }).expect(400);
  });

  it('moves a back translation in place, without touching the draft revision', async () => {
    const created = await ready();
    const ko = {
      title: '렌트',
      slug: `rent-ko-${randomUUID().slice(0, 8)}`,
      description: '설명',
      seenViRevision: 1,
    };
    await save(owner, created.id, 'ko', null, ko).expect(200);
    await publish(owner, created.id, 'ko', 1).expect(200);
    const row = () =>
      prisma.articleTranslation.findFirstOrThrow({
        where: { articleId: created.id, locale: 'ko' },
      });

    const set = (
      await save(owner, created.id, 'ko', 1, { ...ko, backTranslation: 'Thuê xe' }).expect(200)
    ).body as Article;
    expect(tab(set, 'ko')).toMatchObject({
      status: 'PUBLISHED',
      revision: 1,
      backTranslation: 'Thuê xe',
      backTranslationRevision: 1,
    });
    // The same base revision still saves: nothing moved under the writer agent.
    const again = (
      await save(owner, created.id, 'ko', 1, { ...ko, backTranslation: 'Thuê xe máy' }).expect(200)
    ).body as Article;
    expect(tab(again, 'ko')).toMatchObject({ revision: 1, backTranslation: 'Thuê xe máy' });
    expect((await row()).publishedRevision).toBe(1);
    const audit = await prisma.auditLog.findFirstOrThrow({
      where: {
        action: 'ARTICLE_DRAFT_SAVED',
        entityId: created.id,
        after: { path: ['backTranslation'], equals: 'set' },
      },
    });
    expect(JSON.stringify(audit.after)).not.toContain('Thuê xe');

    // A draft edit makes the text stale; the same text sent again re-confirms it.
    const edited = (await save(owner, created.id, 'ko', 1, { ...ko, title: '렌트 2' }).expect(200))
      .body as Article;
    expect(tab(edited, 'ko')).toMatchObject({
      status: 'CHANGED',
      revision: 2,
      backTranslationRevision: 1,
    });
    const confirmed = (
      await save(owner, created.id, 'ko', 2, {
        ...ko,
        title: '렌트 2',
        backTranslation: 'Thuê xe máy',
      }).expect(200)
    ).body as Article;
    expect(tab(confirmed, 'ko')).toMatchObject({ revision: 2, backTranslationRevision: 2 });

    const cleared = (
      await save(owner, created.id, 'ko', 2, {
        ...ko,
        title: '렌트 2',
        backTranslation: null,
      }).expect(200)
    ).body as Article;
    expect(tab(cleared, 'ko')).toMatchObject({
      revision: 2,
      backTranslation: null,
      backTranslationRevision: null,
    });
  });

  it('lets a back-translation-only save clear the Vietnamese-changed label', async () => {
    const created = await ready();
    const ko = {
      title: '렌트',
      slug: `rent-ko-${randomUUID().slice(0, 8)}`,
      description: '설명',
      seenViRevision: 1,
    };
    await save(owner, created.id, 'ko', null, ko).expect(200);
    const vi = (await save(owner, created.id, 'vi', 1, { title: 'Moi' }).expect(200))
      .body as Article;
    expect(tab(vi, 'ko')?.stale).toBe(true);
    const row = () =>
      prisma.articleTranslation.findFirstOrThrow({
        where: { articleId: created.id, locale: 'ko' },
      });
    const before = await row();

    const confirmed = (
      await save(owner, created.id, 'ko', 1, {
        ...ko,
        seenViRevision: vi.viRevision,
        backTranslation: 'Thuê xe',
      }).expect(200)
    ).body as Article;
    expect(tab(confirmed, 'ko')).toMatchObject({ revision: 1, stale: false });
    const after = await row();
    expect(after.viRevisionSeen).toBe(confirmed.viRevision);
    expect(after.revision).toBe(before.revision);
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

    article = (
      await save(owner, created.id, 'en', 1, { title: 'E2', seenViRevision: 2 }).expect(200)
    ).body as Article;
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

  it('clears the label only up to the Vietnamese revision the saver saw', async () => {
    const created = (await create(owner, 'vi', { title: 'V1', slug: 'seen-vi' }).expect(201))
      .body as Article;
    expect(created.viRevision).toBe(1);
    await save(owner, created.id, 'en', null, { title: 'E1', seenViRevision: 1 }).expect(200);
    // The writer loads the English tab at viRevision 1; the owner then changes the Vietnamese one.
    const moved = (await save(owner, created.id, 'vi', 1, { title: 'V2' }).expect(200))
      .body as Article;
    expect(moved.viRevision).toBe(2);
    expect(tab(moved, 'en')?.stale).toBe(true);

    // A save without the field leaves the label as it is.
    const plain = (await save(writer, created.id, 'en', 1, { title: 'E2' }).expect(200))
      .body as Article;
    expect(tab(plain, 'en')).toMatchObject({ revision: 2, stale: true });
    // The writer saves what they saw (1): still flagged.
    const old = (
      await save(writer, created.id, 'en', 2, { title: 'E3', seenViRevision: 1 }).expect(200)
    ).body as Article;
    expect(tab(old, 'en')).toMatchObject({ revision: 3, stale: true });
    // The same words again with the old number: the no-op path keeps the label too.
    const noop = (
      await save(writer, created.id, 'en', 3, { title: 'E3', seenViRevision: 1 }).expect(200)
    ).body as Article;
    expect(tab(noop, 'en')).toMatchObject({ revision: 3, stale: true });
    // A save that saw the latest revision clears it.
    const fresh = (
      await save(writer, created.id, 'en', 3, { title: 'E4', seenViRevision: 2 }).expect(200)
    ).body as Article;
    expect(tab(fresh, 'en')).toMatchObject({ revision: 4, stale: false });
    // A number from the future never goes past the current revision, and a lower one never undoes.
    await save(owner, created.id, 'vi', 2, { title: 'V3' }).expect(200);
    const later = (
      await save(writer, created.id, 'en', 4, { title: 'E5', seenViRevision: 1 }).expect(200)
    ).body as Article;
    expect(tab(later, 'en')?.stale).toBe(true);
    const ahead = (
      await save(writer, created.id, 'en', 5, { title: 'E6', seenViRevision: 99 }).expect(200)
    ).body as Article;
    expect(tab(ahead, 'en')?.stale).toBe(false);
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
    const seen = (
      await save(owner, created.id, 'en', 1, { title: 'En', seenViRevision: 2 }).expect(200)
    ).body as Article;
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
        `{"target":{"kind":"GUIDE"},"locale":"vi","draft":{"title":"","slug":"","description":"","body":{"type":"doc","content":[${node}]}}}`,
      )
      .expect(400);
    expect((createRes.body as Problem).code).toBe('VALIDATION_FAILED');
  });

  const createFor = (agent: Agent, target: Record<string, unknown>, over = {}) =>
    agent
      .post('/api/v1/articles')
      .set(csrf)
      .send({ target, locale: 'vi', draft: draft({ title: '', ...over }) });

  const modelRow = (name: string, isActive = true) =>
    prisma.bikeModel.create({ data: modelData(name, isActive) });

  it('creates one article per page and per model', async () => {
    const first = await createFor(
      owner,
      { kind: 'PAGE', page: 'ABOUT' },
      { title: 'About' },
    ).expect(201);
    expect((first.body as Article).target).toEqual({ kind: 'PAGE', page: 'ABOUT' });
    expect((first.body as Article).modelName).toBeNull();
    const again = await createFor(owner, { kind: 'PAGE', page: 'ABOUT' }).expect(409);
    expect((again.body as Problem).code).toBe('CONFLICT_ARTICLE_EXISTS');

    const model = await modelRow('Vision Target');
    const made = await createFor(owner, { kind: 'MODEL', modelId: model.id }).expect(201);
    expect((made.body as Article).target).toEqual({ kind: 'MODEL', modelId: model.id });
    expect((made.body as Article).modelName).toBe('Vision Target');
    const second = await createFor(owner, { kind: 'MODEL', modelId: model.id }).expect(409);
    expect((second.body as Problem).code).toBe('CONFLICT_ARTICLE_EXISTS');
    const missing = await createFor(owner, { kind: 'MODEL', modelId: 'no-such-model' }).expect(404);
    expect((missing.body as Problem).code).toBe('NOT_FOUND');
    const audit = await prisma.auditLog.findFirstOrThrow({
      where: { action: 'ARTICLE_CREATED', entityId: (made.body as Article).id },
    });
    expect(audit.after).toMatchObject({ target: { kind: 'MODEL', modelId: model.id } });
    const listed = (await owner.get('/api/v1/articles').expect(200)).body as {
      data: ArticleListItem[];
    };
    expect(listed.data.find((item) => item.id === (made.body as Article).id)).toMatchObject({
      target: { kind: 'MODEL', modelId: model.id },
      modelName: 'Vision Target',
      title: '',
    });
  });

  it('refuses two articles for one page at once', async () => {
    const results = await Promise.all([
      createFor(owner, { kind: 'PAGE', page: 'FAQ' }, { title: 'One' }),
      createFor(owner, { kind: 'PAGE', page: 'FAQ' }, { title: 'Two' }),
    ]);
    expect(results.map((res) => res.status).sort()).toEqual([201, 409]);
    const refused = results.find((res) => res.status === 409);
    expect((refused?.body as Problem).code).toBe('CONFLICT_ARTICLE_EXISTS');
    expect(await prisma.article.count({ where: { page: 'FAQ' } })).toBe(1);
  });

  it('keeps pages and model descriptions without a slug', async () => {
    const page = (
      await createFor(owner, { kind: 'PAGE', page: 'CONTACT' }, { title: 'Contact' }).expect(201)
    ).body as Article;
    const refused = await save(owner, page.id, 'vi', 1, {
      title: 'Contact',
      slug: 'contact',
    }).expect(400);
    expect((refused.body as Problem).code).toBe('VALIDATION_FAILED');
    expect(problems(refused)).toEqual(['slug:articleSlugNotAllowed']);
    const kept = (await save(owner, page.id, 'vi', 1, { title: 'Contact 2', slug: '' }).expect(200))
      .body as Article;
    expect(tab(kept, 'vi')).toMatchObject({ slug: '', title: 'Contact 2' });
    const stored = await prisma.articleTranslation.findFirstOrThrow({
      where: { articleId: page.id },
    });
    expect(stored.slug).toBeNull();
  });

  it('lists the targets', async () => {
    await createFor(owner, { kind: 'PAGE', page: 'PRIVACY' }, { title: 'Privacy' }).expect(201);
    const live = await modelRow('Targets Live');
    const retiredWith = await modelRow('Targets Retired With', false);
    const retiredWithout = await modelRow('Targets Retired Without', false);
    const made = (await createFor(owner, { kind: 'MODEL', modelId: retiredWith.id }).expect(201))
      .body as Article;
    const res = await writer.get('/api/v1/articles/targets').expect(200);
    const targets = res.body as ArticleTargets;
    expect(targets.pages.map((entry) => entry.page)).toEqual([...SITE_PAGES]);
    expect(targets.pages.find((entry) => entry.page === 'PRIVACY')?.articleId).toEqual(
      expect.any(String),
    );
    expect(targets.pages.find((entry) => entry.page === 'TERMS')?.articleId).toBeNull();
    const byId = new Map(targets.models.map((entry) => [entry.modelId, entry]));
    expect(byId.get(live.id)).toMatchObject({ retired: false, articleId: null });
    expect(byId.get(retiredWith.id)).toMatchObject({ retired: true, articleId: made.id });
    expect(byId.has(retiredWithout.id)).toBe(false);
    const names = targets.models.map((entry) => entry.name);
    expect(names).toEqual([...names].sort());
    await staff.get('/api/v1/articles/targets').expect(403);
  });

  it('lists articles newest edit first, and by kind', async () => {
    const older = (await create(owner, 'en', { title: 'Older' }).expect(201)).body as Article;
    const newer = (await create(owner, 'ko', { title: 'Newer' }).expect(201)).body as Article;
    await save(owner, older.id, 'vi', null, { title: 'Cũ nhất' }).expect(200);
    const model = await modelRow('List By Kind');
    const described = (await createFor(owner, { kind: 'MODEL', modelId: model.id }).expect(201))
      .body as Article;
    const res = await writer.get('/api/v1/articles').query({ kind: 'GUIDE' }).expect(200);
    const data = (res.body as { data: ArticleListItem[] }).data;
    expect(data[0]?.id).toBe(older.id);
    expect(data[0]?.title).toBe('Cũ nhất');
    const item = data.find((entry) => entry.id === newer.id);
    expect(item).toMatchObject({ title: 'Newer', tabs: [{ locale: 'ko', status: 'DRAFT' }] });
    const all = await writer.get('/api/v1/articles').expect(200);
    const everything = (all.body as { data: ArticleListItem[] }).data;
    expect(everything.length).toBeGreaterThan(data.length);
    expect(everything.find((entry) => entry.id === described.id)?.target.kind).toBe('MODEL');
    expect(data.some((entry) => entry.id === described.id)).toBe(false);
    expect(data.every((entry) => entry.target.kind === 'GUIDE')).toBe(true);
    expect(everything.map((entry) => entry.id)).toEqual(
      expect.arrayContaining(data.map((entry) => entry.id)),
    );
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
      .send({ target: { kind: 'GUIDE' }, locale: 'vi', draft: draft() })
      .expect(403);
  });

  it('publishes a tab as a new version', async () => {
    const created = await ready({ title: 'One' });
    const first = (await publish(owner, created.id, 'vi', 1).expect(200)).body as Article;
    expect(tab(first, 'vi')).toMatchObject({
      status: 'PUBLISHED',
      live: { number: 1, slug: tab(created, 'vi')?.slug },
    });
    const row = await prisma.articleTranslation.findFirstOrThrow({
      where: { articleId: created.id, locale: 'vi' },
    });
    expect(row).toMatchObject({ publishedSlug: tab(created, 'vi')?.slug, publishedRevision: 1 });

    const edited = (
      await save(owner, created.id, 'vi', 1, { ...draftOf(created), title: 'Two' }).expect(200)
    ).body as Article;
    expect(tab(edited, 'vi')?.status).toBe('CHANGED');
    const second = (await publish(owner, created.id, 'vi', 2).expect(200)).body as Article;
    expect(tab(second, 'vi')).toMatchObject({ status: 'PUBLISHED', live: { number: 2 } });

    const list = (
      await writer.get(`/api/v1/articles/${created.id}/translations/vi/versions`).expect(200)
    ).body as { data: ArticleVersion[] };
    expect(list.data.map((v) => [v.number, v.title, v.live])).toEqual([
      [2, 'Two', true],
      [1, 'One', false],
    ]);
    expect(list.data[0]?.publishedBy.displayName).toBe('chu');
    expect(
      await prisma.auditLog.count({ where: { action: 'ARTICLE_PUBLISHED', entityId: created.id } }),
    ).toBe(2);

    const gone = (
      await owner
        .post(`/api/v1/articles/${created.id}/translations/vi/unpublish`)
        .set(csrf)
        .expect(200)
    ).body as Article;
    expect(tab(gone, 'vi')).toMatchObject({ status: 'DRAFT', live: null });
    const cleared = await prisma.articleTranslation.findFirstOrThrow({
      where: { articleId: created.id, locale: 'vi' },
    });
    expect(cleared).toMatchObject({
      publishedVersionId: null,
      publishedSlug: null,
      publishedRevision: null,
    });
    expect(await prisma.articleVersion.count({ where: { articleId: created.id } })).toBe(2);
    expect(
      await prisma.auditLog.count({
        where: { action: 'ARTICLE_UNPUBLISHED', entityId: created.id },
      }),
    ).toBe(1);
    // Publishing again after the take-down puts the web back on a new version (number 3), even
    // though the revision is the one that was live before.
    const third = (await publish(owner, created.id, 'vi', 2).expect(200)).body as Article;
    expect(tab(third, 'vi')?.live?.number).toBe(3);
  });

  it('publishes the same revision twice as one version', async () => {
    const created = await ready({ title: 'Twice' });
    await publish(owner, created.id, 'vi', 1).expect(200);
    const again = (await publish(owner, created.id, 'vi', 1).expect(200)).body as Article;
    expect(tab(again, 'vi')).toMatchObject({ status: 'PUBLISHED', live: { number: 1 } });
    expect(await prisma.articleVersion.count({ where: { articleId: created.id } })).toBe(1);
    expect(
      await prisma.auditLog.count({ where: { action: 'ARTICLE_PUBLISHED', entityId: created.id } }),
    ).toBe(1);
  });

  it('refuses to publish a stored body that no longer fits the schema', async () => {
    const created = await ready();
    await prisma.articleTranslation.updateMany({
      where: { articleId: created.id, locale: 'vi' },
      data: { body: { type: 'doc', content: [{ type: 'codeBlock' }] } },
    });
    const res = await publish(owner, created.id, 'vi', 1).expect(422);
    expect((res.body as Problem).code).toBe('ARTICLE_NOT_PUBLISHABLE');
    expect(problems(res)).toEqual(['body:INVALID']);
    expect(JSON.stringify(res.body)).not.toMatch(/zod|invalid_/i);
  });

  it('opens and unpublishes an article whose stored body no longer parses', async () => {
    const created = await ready({ title: 'Broken' });
    await save(owner, created.id, 'en', null, {
      title: 'English',
      slug: 'broken-en',
      description: 'About it',
    }).expect(200);
    await publish(owner, created.id, 'en', 1).expect(200);
    await prisma.articleTranslation.updateMany({
      where: { articleId: created.id, locale: 'en' },
      data: { body: { type: 'doc', content: [{ type: 'codeBlock' }] } },
    });

    const opened = (await owner.get(`/api/v1/articles/${created.id}`).expect(200)).body as {
      translations: { locale: string; body: unknown }[];
    };
    expect(opened.translations.find((t) => t.locale === 'en')?.body).toBeNull();
    expect(opened.translations.find((t) => t.locale === 'vi')?.body).not.toBeNull();

    const gone = (
      await owner
        .post(`/api/v1/articles/${created.id}/translations/en/unpublish`)
        .set(csrf)
        .expect(200)
    ).body as Article;
    expect(tab(gone, 'en')).toMatchObject({ status: 'DRAFT', live: null, body: null });

    const fixed = (
      await save(owner, created.id, 'en', 1, {
        title: 'English',
        slug: 'broken-en',
        body: doc('Fixed'),
      }).expect(200)
    ).body as Article;
    expect(tab(fixed, 'en')?.body).toEqual(doc('Fixed'));
    const again = (await owner.get(`/api/v1/articles/${created.id}`).expect(200)).body as Article;
    expect(tab(again, 'en')?.body).toEqual(doc('Fixed'));
  });

  it('refuses to publish what is incomplete or stale', async () => {
    const lacking = await ready({ description: '', title: '' });
    const none = await publish(owner, lacking.id, 'vi', 1).expect(422);
    expect((none.body as Problem).code).toBe('ARTICLE_NOT_PUBLISHABLE');
    expect(problems(none)).toEqual(['description:REQUIRED', 'title:REQUIRED']);

    const withPhoto = await ready();
    const photoId = await addPhoto(withPhoto.id);
    const image = (alt: string) => ({
      type: 'doc',
      content: [{ type: 'image', attrs: { photoId, alt, caption: '' } }],
    });
    await save(owner, withPhoto.id, 'vi', 1, { ...draftOf(withPhoto), body: image('') }).expect(
      200,
    );
    const blank = await publish(owner, withPhoto.id, 'vi', 2).expect(422);
    expect(problems(blank)).toEqual(['body:ALT_REQUIRED']);

    await save(owner, withPhoto.id, 'vi', 2, {
      ...draftOf(withPhoto),
      body: image('A bike'),
    }).expect(200);
    await prisma.photo.update({ where: { id: photoId }, data: { hidden: true } });
    const hidden = await publish(owner, withPhoto.id, 'vi', 3).expect(422);
    expect(problems(hidden)).toEqual(['body:PHOTO_MISSING']);

    const retired = await prisma.bikeModel.create({ data: modelData('Old Wave', false) });
    const values = await ready();
    const shopValue = {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [{ type: 'shopValue', attrs: { key: 'MODEL_DAY', modelId: retired.id } }],
        },
      ],
    };
    await save(owner, values.id, 'vi', 1, { ...draftOf(values), body: shopValue }).expect(200);
    const gone = await publish(owner, values.id, 'vi', 2).expect(422);
    expect(problems(gone)).toEqual(['body:SHOP_VALUE_MISSING']);
    const hours = {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [{ type: 'shopValue', attrs: { key: 'OPENING_HOURS', modelId: null } }],
        },
      ],
    };
    await save(owner, values.id, 'vi', 2, { ...draftOf(values), body: hours }).expect(200);
    const noHours = await publish(owner, values.id, 'vi', 3).expect(422);
    expect(problems(noHours)).toEqual(['body:SHOP_VALUE_MISSING']);
    const active = await prisma.bikeModel.create({ data: modelData('New Wave', true) });
    await save(owner, values.id, 'vi', 3, {
      ...draftOf(values),
      body: {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [{ type: 'shopValue', attrs: { key: 'MODEL_DAY', modelId: active.id } }],
          },
        ],
      },
    }).expect(200);
    await publish(owner, values.id, 'vi', 4).expect(200);

    const stale = await ready();
    await save(owner, stale.id, 'vi', 1, { ...draftOf(stale), title: 'Newer' }).expect(200);
    const late = await publish(owner, stale.id, 'vi', 1).expect(409);
    expect((late.body as Problem).code).toBe('ARTICLE_CHANGED');
    await publish(owner, stale.id, 'en', 1).expect(404);
    await publish(owner, 'nope', 'vi', 1).expect(404);

    // A slug on the web under another article blocks the publish.
    const holder = await ready({ slug: 'held-slug' });
    await publish(owner, holder.id, 'vi', 1).expect(200);
    await save(owner, holder.id, 'vi', 1, { ...draftOf(holder), slug: 'moved-on' }).expect(200);
    const clash = await ready({ slug: 'clash-slug' });
    // Only a write that skips the api puts a taken slug into a draft.
    await prisma.articleTranslation.update({
      where: { articleId_locale: { articleId: clash.id, locale: 'vi' } },
      data: { slug: 'held-slug' },
    });
    const taken = await publish(owner, clash.id, 'vi', 1).expect(422);
    expect(problems(taken)).toEqual(['slug:CONFLICT_SLUG_TAKEN']);
  });

  it('publishes video, map and chat blocks', async () => {
    const blocks = (videoTitle: string) => ({
      type: 'doc',
      content: [
        {
          type: 'video',
          attrs: { provider: 'youtube', videoId: 'dQw4w9WgXcQ', title: videoTitle },
        },
        { type: 'map', attrs: { lat: 16.0544, lng: 108.2022, zoom: 14, label: 'Our shop' } },
        { type: 'chatButtons' },
      ],
    });
    const created = (
      await create(owner, 'en', {
        title: 'Blocks',
        slug: `blocks-${randomUUID().slice(0, 8)}`,
        description: 'About it',
        body: blocks(''),
      }).expect(201)
    ).body as Article;
    await file(created.id);

    const blank = await publish(owner, created.id, 'en', 1).expect(422);
    expect(problems(blank)).toEqual(['body:VIDEO_TITLE_REQUIRED']);

    await save(owner, created.id, 'en', 1, {
      ...draftOf(created, 'en'),
      body: blocks('How to ride'),
    }).expect(200);
    await publish(owner, created.id, 'en', 2).expect(200);

    const site = await request(app.getHttpServer())
      .get(`/api/v1/public/articles/${created.id}/en`)
      .expect(200);
    expect((site.body as { body: unknown }).body).toEqual(blocks('How to ride'));
  });

  it('restores a version into the draft', async () => {
    const created = await ready({ title: 'Old title' });
    await publish(owner, created.id, 'vi', 1).expect(200);
    await save(owner, created.id, 'vi', 1, { ...draftOf(created), title: 'New title' }).expect(200);
    await publish(owner, created.id, 'vi', 2).expect(200);
    await save(owner, created.id, 'en', null, { title: 'En', slug: 'en-slug' }).expect(200);

    const url = `/api/v1/articles/${created.id}/translations/vi/versions/1/restore`;
    const restored = (await owner.post(url).set(csrf).send({ baseRevision: 2 }).expect(200))
      .body as Article;
    expect(tab(restored, 'vi')).toMatchObject({
      title: 'Old title',
      status: 'CHANGED',
      revision: 3,
    });
    expect(tab(restored, 'en')?.stale).toBe(true);
    expect(
      await prisma.auditLog.count({ where: { action: 'ARTICLE_RESTORED', entityId: created.id } }),
    ).toBe(1);

    const late = await owner.post(url).set(csrf).send({ baseRevision: 2 }).expect(409);
    expect((late.body as Problem).code).toBe('ARTICLE_CHANGED');
    // The draft already has the words of the version: nothing changes.
    const same = (await owner.post(url).set(csrf).send({ baseRevision: 3 }).expect(200))
      .body as Article;
    expect(tab(same, 'vi')?.revision).toBe(3);
    await owner
      .post(`/api/v1/articles/${created.id}/translations/vi/versions/9/restore`)
      .set(csrf)
      .send({ baseRevision: 3 })
      .expect(404);

    // A slug another article took since is refused, and nothing is written.
    const other = await ready({ slug: 'other-slug' });
    await save(owner, created.id, 'vi', 3, { ...draftOf(created), slug: 'moved-slug' }).expect(200);
    await publish(owner, created.id, 'vi', 4).expect(200);
    await prisma.articleTranslation.update({
      where: { articleId_locale: { articleId: other.id, locale: 'vi' } },
      data: { slug: tab(created, 'vi')?.slug ?? '' },
    });
    const clash = await owner
      .post(`/api/v1/articles/${created.id}/translations/vi/versions/1/restore`)
      .set(csrf)
      .send({ baseRevision: 4 })
      .expect(409);
    expect((clash.body as Problem).code).toBe('CONFLICT_SLUG_TAKEN');
  });

  const setGuide = (agent: Agent, id: string, details: Record<string, unknown>) =>
    agent.put(`/api/v1/articles/${id}/guide`).set(csrf).send(details);

  const guideAudits = (id: string) =>
    prisma.auditLog.findMany({
      where: { action: 'ARTICLE_GUIDE_SET', entityId: id },
      orderBy: { createdAt: 'asc' },
    });

  it('files a guide under a topic with its author, on the article itself', async () => {
    const created = (await create(writer, 'vi').expect(201)).body as Article;
    expect(created.guide).toEqual({ topic: null, authorName: '' });

    const set = await setGuide(owner, created.id, {
      topic: 'FOOD_OUT',
      authorName: '  Test Writer ',
    }).expect(200);
    expect((set.body as Article).guide).toEqual({ topic: 'FOOD_OUT', authorName: 'Test Writer' });
    expect((set.body as Article).translations).toEqual(created.translations);
    const read = await writer.get(`/api/v1/articles/${created.id}`).expect(200);
    expect((read.body as Article).guide).toEqual({ topic: 'FOOD_OUT', authorName: 'Test Writer' });

    await setGuide(owner, created.id, { topic: 'FOOD_OUT', authorName: 'Test Writer' }).expect(200);
    const audits = await guideAudits(created.id);
    expect(audits).toHaveLength(1);
    expect(audits[0]).toMatchObject({
      actorId: ownerId,
      entityType: 'Article',
      before: { topic: null, authorName: '' },
      after: { topic: 'FOOD_OUT', authorName: 'Test Writer' },
    });

    await setGuide(owner, created.id, { topic: null, authorName: '' }).expect(200);
    expect(await guideAudits(created.id)).toHaveLength(2);
  });

  it('lets only who may publish set the topic and author', async () => {
    const created = (await create(writer, 'vi').expect(201)).body as Article;
    const details = { topic: 'ROAD_TRIPS', authorName: 'Test Writer' };
    await setGuide(writer, created.id, details).expect(403);
    await setGuide(staff, created.id, details).expect(403);
    expect(await guideAudits(created.id)).toEqual([]);
  });

  it('refuses a topic that does not exist, a long name, and an article that is no guide', async () => {
    const created = (await create(owner, 'vi').expect(201)).body as Article;
    await setGuide(owner, created.id, { topic: 'NEWS', authorName: '' }).expect(400);
    await setGuide(owner, created.id, { topic: null, authorName: 'a'.repeat(61) }).expect(400);
    await setGuide(owner, 'nope', { topic: null, authorName: '' }).expect(404);

    const page = (
      await owner
        .post('/api/v1/articles')
        .set(csrf)
        .send({ target: { kind: 'PAGE', page: 'TERMS' }, locale: 'vi', draft: draft() })
        .expect(201)
    ).body as Article;
    expect(page.guide).toBeNull();
    const res = await setGuide(owner, page.id, { topic: 'ROAD_TRIPS', authorName: '' }).expect(422);
    expect(res.body).toMatchObject({
      code: 'VALIDATION_FAILED',
      errors: [{ field: 'topic', message: 'articleGuideOnly' }],
    });
    expect(await guideAudits(page.id)).toEqual([]);
  });

  it('does not publish a guide without a topic', async () => {
    const created = (
      await create(owner, 'vi', {
        title: 'No topic',
        slug: `no-topic-${randomUUID().slice(0, 8)}`,
        description: 'About it',
      }).expect(201)
    ).body as Article;
    const res = await publish(owner, created.id, 'vi', 1).expect(422);
    expect((res.body as Problem).code).toBe('ARTICLE_NOT_PUBLISHABLE');
    expect(problems(res)).toEqual(['topic:TOPIC_REQUIRED']);
    await setGuide(owner, created.id, { topic: 'LICENCE_LAW', authorName: '' }).expect(200);
    await publish(owner, created.id, 'vi', 1).expect(200);
  });

  it('keeps the topic of a guide while any language of it is on the web', async () => {
    const created = await ready();
    const both = (await save(owner, created.id, 'en', null, {
      title: 'Ready',
      slug: `ready-en-${randomUUID().slice(0, 8)}`,
      description: 'About it',
    }).expect(200)) as { body: Article };
    await publish(owner, created.id, 'vi', 1).expect(200);
    await publish(owner, created.id, 'en', tab(both.body, 'en')?.revision ?? 0).expect(200);
    const unpublish = (locale: string) =>
      owner
        .post(`/api/v1/articles/${created.id}/translations/${locale}/unpublish`)
        .set(csrf)
        .expect(200);
    const clear = { topic: null, authorName: 'Test Writer' };

    for (const down of ['vi', 'en']) {
      const res = await setGuide(owner, created.id, clear).expect(422);
      expect((res.body as Problem).code).toBe('ARTICLE_NOT_PUBLISHABLE');
      expect(problems(res)).toEqual(['topic:TOPIC_REQUIRED']);
      // One language is still on the web after the first of these.
      await unpublish(down);
    }
    expect(await guideAudits(created.id)).toEqual([]);
    const kept = await owner.get(`/api/v1/articles/${created.id}`).expect(200);
    expect((kept.body as Article).guide).toEqual({ topic: 'ROAD_TRIPS', authorName: '' });

    // Every language is taken down: the topic may go.
    const cleared = await setGuide(owner, created.id, clear).expect(200);
    expect((cleared.body as Article).guide).toEqual(clear);
  });

  it('lets the author of a live guide change, and its topic for another', async () => {
    const created = await ready();
    await publish(owner, created.id, 'vi', 1).expect(200);
    const named = { topic: 'ROAD_TRIPS', authorName: 'Test Writer' };
    const renamed = await setGuide(owner, created.id, named).expect(200);
    expect((renamed.body as Article).guide).toEqual(named);
    await setGuide(owner, created.id, { ...named, topic: 'FOOD_OUT' }).expect(200);
    expect(await guideAudits(created.id)).toHaveLength(2);
  });

  it('lets a guide that was never published lose its topic', async () => {
    const created = await ready();
    const res = await setGuide(owner, created.id, { topic: null, authorName: '' }).expect(200);
    expect((res.body as Article).guide).toEqual({ topic: null, authorName: '' });
  });

  it('lets only the owner publish', async () => {
    const created = await ready();
    const id = created.id;
    await writer
      .post(`/api/v1/articles/${id}/translations/vi/publish`)
      .set(csrf)
      .send({ revision: 1 })
      .expect(403);
    await writer.post(`/api/v1/articles/${id}/translations/vi/unpublish`).set(csrf).expect(403);
    await writer
      .post(`/api/v1/articles/${id}/translations/vi/versions/1/restore`)
      .set(csrf)
      .send({ baseRevision: 1 })
      .expect(403);
    await staff.get(`/api/v1/articles/${id}/translations/vi/versions`).expect(403);
    await staff.post(`/api/v1/articles/${id}/translations/vi/preview`).set(csrf).expect(403);
    const res = await writer
      .post(`/api/v1/articles/${id}/translations/vi/preview`)
      .set(csrf)
      .expect(200);
    const preview = res.body as { url: string; expiresAt: string };
    const url = new URL(preview.url);
    expect(url.origin + url.pathname).toBe('http://127.0.0.1:3000/api/preview');
    const token = url.searchParams.get('token') ?? '';
    expect(verifyPreviewToken(token, process.env.JWT_ACCESS_SECRET ?? '', new Date())).toEqual({
      articleId: id,
      locale: 'vi',
    });
    expect(Date.parse(preview.expiresAt) - Date.now()).toBeGreaterThan(
      PREVIEW_TOKEN_TTL_MS - 60_000,
    );
    expect(Date.parse(preview.expiresAt) - Date.now()).toBeLessThanOrEqual(PREVIEW_TOKEN_TTL_MS);
  });

  it('asks a preview for a title and a slug, and for the site address', async () => {
    const created = (await create(owner, 'vi', { title: '', slug: '' }).expect(201))
      .body as Article;
    const url = `/api/v1/articles/${created.id}/translations/vi/preview`;
    const refused = await writer.post(url).set(csrf).expect(422);
    expect((refused.body as Problem).code).toBe('VALIDATION_FAILED');
    expect(problems(refused)).toEqual(['slug:REQUIRED', 'title:REQUIRED']);
    await writer
      .post(`/api/v1/articles/${created.id}/translations/en/preview`)
      .set(csrf)
      .expect(404);

    config.set('SITE_URL', '');
    try {
      const made = await ready();
      const res = await owner
        .post(`/api/v1/articles/${made.id}/translations/vi/preview`)
        .set(csrf)
        .expect(503);
      expect((res.body as Problem).code).toBe('PREVIEW_UNAVAILABLE');
    } finally {
      config.set('SITE_URL', SITE_URL);
    }
  });

  it('lets a published slug block a draft elsewhere', async () => {
    const a = (await create(owner, 'en', { title: 'A', slug: 'x', description: 'd' }).expect(201))
      .body as Article;
    await file(a.id);
    await publish(owner, a.id, 'en', 1).expect(200);
    await save(owner, a.id, 'en', 1, { ...draftOf(a, 'en'), slug: 'y' }).expect(200);
    const b = (await create(owner, 'vi', { title: 'B' }).expect(201)).body as Article;
    const taken = await save(owner, b.id, 'en', null, { title: 'B', slug: 'x' }).expect(409);
    expect((taken.body as Problem).code).toBe('CONFLICT_SLUG_TAKEN');
    // After the first article is taken off the web, the slug is free again.
    await owner.post(`/api/v1/articles/${a.id}/translations/en/unpublish`).set(csrf).expect(200);
    await save(owner, b.id, 'en', null, { title: 'B', slug: 'x' }).expect(200);
  });

  it('tells a slug index violation from any other unique violation', async () => {
    const a = (await create(owner, 'en', { title: 'A', slug: 'viol-a' }).expect(201))
      .body as Article;
    const b = (await create(owner, 'vi', { title: 'B' }).expect(201)).body as Article;
    const clash = async (data: Record<string, unknown>): Promise<unknown> => {
      try {
        await prisma.articleTranslation.create({
          data: {
            articleId: b.id,
            kind: 'GUIDE',
            locale: 'en',
            body: {},
            updatedById: ownerId,
            ...data,
          },
        });
      } catch (error) {
        return error;
      }
      throw new Error('expected a unique violation');
    };
    expect(isSlugViolation(await clash({ slug: 'viol-a' }))).toBe(true);
    await prisma.articleTranslation.update({
      where: { articleId_locale: { articleId: a.id, locale: 'en' } },
      data: { publishedSlug: 'viol-live' },
    });
    expect(isSlugViolation(await clash({ publishedSlug: 'viol-live' }))).toBe(true);

    // The version number index, even with a slug in the failing call's own data.
    const version = {
      articleId: a.id,
      locale: 'en',
      number: 1,
      title: 'T',
      slug: 'viol-a',
      description: 'D',
      body: {},
      publishedById: ownerId,
    };
    await prisma.articleVersion.create({ data: version });
    const second = await prisma.articleVersion
      .create({ data: version })
      .catch((error: unknown) => error);
    expect(second).toBeInstanceOf(Error);
    expect(isUniqueViolation(second)).toBe(true);
    expect(isSlugViolation(second)).toBe(false);
    // Anything whose constraint cannot be read is not a slug violation.
    expect(isSlugViolation(new Error('slug'))).toBe(false);
  });

  it('tells a model index violation from any other unique violation', async () => {
    const model = await modelRow('Target Violation');
    const article = await prisma.article.create({
      data: { kind: 'MODEL', modelId: model.id, createdById: ownerId },
    });
    const caught = (run: Promise<unknown>): Promise<unknown> =>
      run.then(
        () => {
          throw new Error('expected a unique violation');
        },
        (error: unknown) => error,
      );
    const byModel = await caught(
      prisma.article.create({ data: { kind: 'MODEL', modelId: model.id, createdById: ownerId } }),
    );
    expect(isUniqueViolation(byModel)).toBe(true);
    expect(isArticleTargetViolation(byModel)).toBe(true);
    expect(isSlugViolation(byModel)).toBe(false);

    const version = {
      articleId: article.id,
      locale: 'en',
      number: 1,
      title: 'T',
      slug: '',
      description: 'D',
      body: {},
      publishedById: ownerId,
    };
    await prisma.articleVersion.create({ data: version });
    const second = await caught(prisma.articleVersion.create({ data: version }));
    expect(isUniqueViolation(second)).toBe(true);
    expect(isArticleTargetViolation(second)).toBe(false);
    expect(isArticleTargetViolation(new Error('model_id'))).toBe(false);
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
    expect(data.filter((c) => c.modelName === 'Honda Vision')).toHaveLength(5);
    expect(data.some((c) => c.modelName === 'Retired')).toBe(false);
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
    expect(withHours.filter((c) => c.ref.modelId === null)).toHaveLength(3);
  });
});
