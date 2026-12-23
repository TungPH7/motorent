// @vitest-environment node
import type { SitePage } from '@motorent/contracts/articles';
import type { PublicArticle } from '@motorent/contracts/public-articles';
import { HttpResponse, http } from 'msw';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Locale } from '~/config/i18n';
import { articleEntryFixture, articleFixture, apiUrl } from '~/testing/msw/public-api';
import { server } from '~/testing/msw/server';

// Mutable per-test state read by the single next/headers mock. Registering the same module
// twice with vi.doMock does not reliably let the second factory win.
const headers: { draft: boolean; token: string | undefined } = { draft: false, token: undefined };

beforeEach(() => {
  vi.resetModules();
  headers.draft = false;
  headers.token = undefined;
  vi.doMock('next/headers', () => ({
    draftMode: () => Promise.resolve({ isEnabled: headers.draft }),
    cookies: () =>
      Promise.resolve({ get: () => (headers.token ? { value: headers.token } : undefined) }),
  }));
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

const load = () => import('./articles-data');

const LIST = '/articles';
const one = (id: string, locale: string) => `/articles/${id}/${locale}`;

const pageEntry = (page: SitePage, locale: Locale) =>
  articleEntryFixture({
    id: `page-${page}`,
    kind: 'PAGE',
    page,
    locale,
    slug: '',
    alternates: {},
  });
const modelEntry = (modelSlug: string, locale: Locale) =>
  articleEntryFixture({
    id: `model-${modelSlug}`,
    kind: 'MODEL',
    modelSlug,
    locale,
    slug: '',
    alternates: {},
  });

describe('getGuideEntries', () => {
  it('gives the guides of the list of every kind, and not the pages', async () => {
    let kind: string | null = 'unset';
    server.use(
      http.get(apiUrl(LIST), ({ request }) => {
        kind = new URL(request.url).searchParams.get('kind');
        return HttpResponse.json({ data: [articleEntryFixture(), pageEntry('ABOUT', 'vi')] });
      }),
    );
    const { getGuideEntries } = await load();
    await expect(getGuideEntries()).resolves.toMatchObject([{ slug: 'riding-in-da-nang' }]);
    expect(kind).toBeNull();
  });

  it('is empty before the api has ever answered', async () => {
    server.use(http.get(apiUrl(LIST), () => HttpResponse.error()));
    const { getGuideEntries } = await load();
    await expect(getGuideEntries()).resolves.toEqual([]);
  });
});

describe('getGuideEntriesOrThrow', () => {
  it('throws, for the error page, while the list has never been read', async () => {
    server.use(http.get(apiUrl(LIST), () => HttpResponse.error()));
    const { getGuideEntriesOrThrow } = await load();
    await expect(getGuideEntriesOrThrow()).rejects.toThrow(/never read/);
  });

  it('keeps the last good list when the api fails later, and an empty list read is a real answer', async () => {
    let answer: 'empty' | 'down' = 'empty';
    server.use(
      http.get(apiUrl(LIST), () =>
        answer === 'empty' ? HttpResponse.json({ data: [] }) : HttpResponse.error(),
      ),
    );
    const { getGuideEntriesOrThrow } = await load();
    await expect(getGuideEntriesOrThrow()).resolves.toEqual([]);
    answer = 'down';
    await expect(getGuideEntriesOrThrow()).resolves.toEqual([]);
  });
});

describe('getArticleEntries', () => {
  it('keeps the readable entries when one entry is broken', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { locale: _locale, ...broken } = articleEntryFixture({
      id: 'broken',
      title: 'Secret broken title',
    });
    server.use(
      http.get(apiUrl(LIST), () =>
        HttpResponse.json({
          data: [articleEntryFixture({ id: 'a' }), broken, articleEntryFixture({ id: 'c' })],
        }),
      ),
    );
    const { getArticleEntries } = await load();
    const entries = await getArticleEntries();
    expect(entries.map((entry) => entry.id)).toEqual(['a', 'c']);
    expect(warn).toHaveBeenCalledTimes(1);
    const logged = JSON.stringify(warn.mock.calls);
    expect(logged).toContain('broken');
    expect(logged).not.toContain('Secret broken title');
  });

  it('keeps the last good list when the envelope is wrong', async () => {
    let wrong = false;
    server.use(
      http.get(apiUrl(LIST), () =>
        wrong
          ? HttpResponse.json({ items: [] })
          : HttpResponse.json({ data: [articleEntryFixture()] }),
      ),
    );
    const { getArticleEntries } = await load();
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      await expect(getArticleEntries()).resolves.toHaveLength(1);
      wrong = true;
      vi.setSystemTime(Date.now() + 60_000);
      await expect(getArticleEntries()).resolves.toHaveLength(1);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('getArticle', () => {
  beforeEach(() => {
    server.use(
      http.get(apiUrl(LIST), () =>
        HttpResponse.json({ data: [articleEntryFixture(), articleEntryFixture({ id: 'art2' })] }),
      ),
    );
  });

  it('reads the live article of a language', async () => {
    server.use(http.get(apiUrl(one('art1', 'en')), () => HttpResponse.json(articleFixture())));
    const { getArticle } = await load();
    await expect(getArticle('art1', 'en')).resolves.toMatchObject({ title: 'Riding in Da Nang' });
  });

  it('answers 404 as not found, so the page can say 404', async () => {
    server.use(http.get(apiUrl(one('art1', 'en')), () => HttpResponse.json({}, { status: 404 })));
    const { getArticle } = await load();
    const { ApiNotFoundError } = await import('./public-api');
    await expect(getArticle('art1', 'en')).rejects.toBeInstanceOf(ApiNotFoundError);
  });

  it('throws, for the error page, when the api fails and there is no good answer yet', async () => {
    server.use(http.get(apiUrl(one('art1', 'en')), () => HttpResponse.error()));
    const { getArticle } = await load();
    await expect(getArticle('art1', 'en')).rejects.toThrow();
  });

  it('keeps the last good answer when the api fails later', async () => {
    let fail = false;
    server.use(
      http.get(apiUrl(one('art1', 'en')), () =>
        fail ? HttpResponse.error() : HttpResponse.json(articleFixture()),
      ),
    );
    const { getArticle } = await load();
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      await getArticle('art1', 'en');
      fail = true;
      vi.setSystemTime(Date.now() + 60_000);
      await expect(getArticle('art1', 'en')).resolves.toMatchObject({ slug: 'riding-in-da-nang' });
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('findGuide', () => {
  const current = articleEntryFixture({ id: 'a', slug: 'new-slug', formerSlugs: ['old-slug'] });
  const other = articleEntryFixture({ id: 'b', slug: 'other', locale: 'vi' });

  it('finds the guide by the slug on the web, in that language', async () => {
    const { findGuide } = await load();
    expect(findGuide([current, other], 'en', 'new-slug')).toEqual({ entry: current });
    expect(findGuide([current, other], 'vi', 'other')).toEqual({ entry: other });
  });

  it('sends a former slug to the slug now on the web', async () => {
    const { findGuide } = await load();
    expect(findGuide([current, other], 'en', 'old-slug')).toEqual({
      redirectTo: '/guides/new-slug',
    });
  });

  it('gives the guide whose slug it is now when another guide once had that slug', async () => {
    const { findGuide } = await load();
    const taken = articleEntryFixture({ id: 'c', slug: 'old-slug' });
    expect(findGuide([current, taken], 'en', 'old-slug')).toEqual({ entry: taken });
  });

  it('finds nothing for an unknown slug, or one of another language', async () => {
    const { findGuide } = await load();
    expect(findGuide([current, other], 'en', 'nope')).toBeNull();
    expect(findGuide([current, other], 'ko', 'new-slug')).toBeNull();
    expect(findGuide([current, other], 'en', 'other')).toBeNull();
  });
});

describe('guideEntriesOf', () => {
  it('keeps the guides of a language, the most recently published first', async () => {
    const { guideEntriesOf } = await load();
    const older = articleEntryFixture({ id: 'a', publishedAt: '2026-01-01T00:00:00.000Z' });
    const newer = articleEntryFixture({ id: 'b', publishedAt: '2026-06-01T00:00:00.000Z' });
    const vi = articleEntryFixture({ id: 'c', locale: 'vi' });
    expect(guideEntriesOf([older, vi, newer], 'en')).toEqual([newer, older]);
    expect(guideEntriesOf([older, vi, newer], 'ko')).toEqual([]);
  });
});

describe('loadGuide', () => {
  it('gives the guide with its article, a redirect for a former slug, or nothing', async () => {
    server.use(
      http.get(apiUrl(LIST), () =>
        HttpResponse.json({ data: [articleEntryFixture({ formerSlugs: ['old'] })] }),
      ),
      http.get(apiUrl(one('art1', 'en')), () => HttpResponse.json(articleFixture())),
    );
    const { loadGuide } = await load();
    await expect(loadGuide('en', 'riding-in-da-nang')).resolves.toMatchObject({
      article: { title: 'Riding in Da Nang' },
    });
    await expect(loadGuide('en', 'old')).resolves.toEqual({
      redirectTo: '/guides/riding-in-da-nang',
    });
    await expect(loadGuide('en', 'nope')).resolves.toBeNull();
  });

  it('answers nothing, not an error, when the api says the article is not live', async () => {
    server.use(
      http.get(apiUrl(LIST), () => HttpResponse.json({ data: [articleEntryFixture()] })),
      http.get(apiUrl(one('art1', 'en')), () => HttpResponse.json({}, { status: 404 })),
    );
    const { loadGuide } = await load();
    await expect(loadGuide('en', 'riding-in-da-nang')).resolves.toBeNull();
  });

  it('rejects, not 404, when the list was never read and the api is down', async () => {
    server.use(http.get(apiUrl(LIST), () => HttpResponse.error()));
    const { loadGuide } = await load();
    await expect(loadGuide('en', 'riding-in-da-nang')).rejects.toThrow(/never read/);
  });

  it('does not ask the api about a slug that is not in the list', async () => {
    let asked = 0;
    server.use(
      http.get(apiUrl(LIST), () => HttpResponse.json({ data: [articleEntryFixture()] })),
      http.get(apiUrl('/articles/:id/:locale'), () => {
        asked += 1;
        return HttpResponse.json(articleFixture());
      }),
    );
    const { loadGuide } = await load();
    await loadGuide('en', 'unknown');
    expect(asked).toBe(0);
  });
});

describe('getPreview', () => {
  const PREVIEW = '/article-previews/:token';

  it('reads the draft the token names, every time (never cached)', async () => {
    let reads = 0;
    server.use(
      http.get(apiUrl(PREVIEW), ({ params }) => {
        reads += 1;
        return HttpResponse.json(
          articleFixture({ title: `Draft ${String(params['token'])}`, preview: true }),
        );
      }),
    );
    const { getPreview } = await load();
    await expect(getPreview('a.b')).resolves.toMatchObject({ title: 'Draft a.b', preview: true });
    await getPreview('a.b');
    expect(reads).toBe(2);
  });

  it('is null for a token the api does not accept', async () => {
    server.use(http.get(apiUrl(PREVIEW), () => new HttpResponse(null, { status: 404 })));
    const { getPreview } = await load();
    await expect(getPreview('bad')).resolves.toBeNull();
  });

  it('is null when the api fails, and the log does not carry the token', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    server.use(http.get(apiUrl(PREVIEW), () => HttpResponse.error()));
    const { getPreview } = await load();
    await expect(getPreview('secret.token')).resolves.toBeNull();
    expect(warn).toHaveBeenCalled();
    expect(JSON.stringify(warn.mock.calls)).not.toContain('secret');
  });
});

describe('every kind of article', () => {
  it('finds a page in the list of every kind', async () => {
    let asked: string[] = [];
    server.use(
      http.get(apiUrl(LIST), () =>
        HttpResponse.json({ data: [articleEntryFixture(), pageEntry('ABOUT', 'vi')] }),
      ),
      http.get(apiUrl('/articles/:id/:locale'), ({ params }) => {
        asked.push(`${String(params['id'])}/${String(params['locale'])}`);
        return HttpResponse.json(
          articleFixture({ id: 'page-ABOUT', kind: 'PAGE', page: 'ABOUT', locale: 'vi', slug: '' }),
        );
      }),
    );
    const { loadPage, getArticleEntries } = await load();
    await expect(loadPage('ABOUT', 'vi')).resolves.toMatchObject({ page: 'ABOUT', locale: 'vi' });
    asked = [];
    await expect(loadPage('ABOUT', 'en')).resolves.toBeNull();
    expect(asked).toEqual([]);
    await expect(getArticleEntries()).resolves.toHaveLength(2);
  });

  it('answers a page nothing when the api says it is not live', async () => {
    server.use(
      http.get(apiUrl(LIST), () => HttpResponse.json({ data: [pageEntry('FAQ', 'en')] })),
      http.get(apiUrl('/articles/:id/:locale'), () => HttpResponse.json({}, { status: 404 })),
    );
    const { loadPage } = await load();
    await expect(loadPage('FAQ', 'en')).resolves.toBeNull();
  });

  it('falls back for privacy when the api never answered', async () => {
    server.use(http.get(apiUrl(LIST), () => HttpResponse.json({}, { status: 503 })));
    const { loadPage } = await load();
    await expect(loadPage('PRIVACY', 'en')).resolves.toBeNull();
    await expect(loadPage('ABOUT', 'en')).rejects.toThrow(/never read/);
  });

  it('falls back for privacy, and only privacy, when the article read fails', async () => {
    server.use(
      http.get(apiUrl(LIST), () =>
        HttpResponse.json({ data: [pageEntry('PRIVACY', 'en'), pageEntry('TERMS', 'en')] }),
      ),
      http.get(apiUrl('/articles/:id/:locale'), () => HttpResponse.error()),
    );
    const { loadPage } = await load();
    await expect(loadPage('PRIVACY', 'en')).resolves.toBeNull();
    await expect(loadPage('TERMS', 'en')).rejects.toThrow();
  });

  it('finds a page entry by page and language', async () => {
    const { findPageEntry } = await load();
    const about = pageEntry('ABOUT', 'vi');
    expect(findPageEntry([articleEntryFixture(), about], 'ABOUT', 'vi')).toBe(about);
    expect(findPageEntry([about], 'ABOUT', 'en')).toBeUndefined();
    expect(findPageEntry([about], 'FAQ', 'vi')).toBeUndefined();
  });

  it('gives a model description by model slug and language', async () => {
    server.use(
      http.get(apiUrl(LIST), () =>
        HttpResponse.json({ data: [modelEntry('e2e-evo', 'en'), modelEntry('other', 'en')] }),
      ),
      http.get(apiUrl('/articles/:id/:locale'), ({ params }) =>
        HttpResponse.json(
          articleFixture({
            id: String(params['id']),
            kind: 'MODEL',
            modelSlug: 'e2e-evo',
            slug: '',
          }),
        ),
      ),
    );
    const { loadModelDescription } = await load();
    await expect(loadModelDescription('e2e-evo', 'en')).resolves.toMatchObject({
      modelSlug: 'e2e-evo',
    });
    await expect(loadModelDescription('e2e-evo', 'vi')).resolves.toBeNull();
    await expect(loadModelDescription('nope', 'en')).resolves.toBeNull();
  });

  it('never breaks a model page', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    server.use(http.get(apiUrl(LIST), () => HttpResponse.json({}, { status: 503 })));
    const { loadModelDescription } = await load();
    await expect(loadModelDescription('e2e-evo', 'en')).resolves.toBeNull();
    expect(
      warn.mock.calls.filter(([message]) => message === 'Public api model description unavailable'),
    ).toHaveLength(1);
  });

  it('never breaks a model page when the article read fails', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    server.use(
      http.get(apiUrl(LIST), () => HttpResponse.json({ data: [modelEntry('e2e-evo', 'en')] })),
      http.get(apiUrl('/articles/:id/:locale'), () => HttpResponse.error()),
    );
    const { loadModelDescription } = await load();
    await expect(loadModelDescription('e2e-evo', 'en')).resolves.toBeNull();
    expect(
      warn.mock.calls.filter(([message]) => message === 'Public api model description unavailable'),
    ).toHaveLength(1);
    expect(JSON.stringify(warn.mock.calls)).not.toContain('http');
  });
});

describe('previews of pages and model descriptions', () => {
  const draft = (overrides: Partial<PublicArticle>) =>
    articleFixture({ preview: true, slug: '', ...overrides });

  // React's cache outlives vi.resetModules, so each test uses a token of its own.
  async function loadWithDraft(token: string) {
    headers.draft = true;
    headers.token = token;
    return load();
  }

  it('shows the draft of a page, even before its list entry exists', async () => {
    server.use(
      http.get(apiUrl(LIST), () => HttpResponse.json({}, { status: 503 })),
      http.get(apiUrl('/article-previews/:token'), () =>
        HttpResponse.json(draft({ kind: 'PAGE', page: 'TERMS', locale: 'fr' })),
      ),
    );
    const { loadPageOrPreview } = await loadWithDraft('page.token');
    await expect(loadPageOrPreview('TERMS', 'fr')).resolves.toMatchObject({ preview: true });
    await expect(loadPageOrPreview('TERMS', 'en')).rejects.toThrow(/never read/);
    await expect(loadPageOrPreview('FAQ', 'fr')).rejects.toThrow(/never read/);
  });

  it('shows the draft of a model description for that model and language only', async () => {
    server.use(
      http.get(apiUrl(LIST), () => HttpResponse.json({}, { status: 503 })),
      http.get(apiUrl('/article-previews/:token'), () =>
        HttpResponse.json(draft({ kind: 'MODEL', modelSlug: 'e2e-evo', locale: 'en' })),
      ),
    );
    const { loadModelDescription } = await loadWithDraft('model.token');
    await expect(loadModelDescription('e2e-evo', 'en')).resolves.toMatchObject({
      preview: true,
    });
    await expect(loadModelDescription('other', 'en')).resolves.toBeNull();
    await expect(loadModelDescription('e2e-evo', 'vi')).resolves.toBeNull();
  });
});
