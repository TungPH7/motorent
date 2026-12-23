import 'server-only';
import type { SitePage } from '@motorent/contracts/articles';
import {
  publicArticleEntrySchema,
  publicArticleSchema,
  type PublicArticle,
  type PublicArticleEntry,
} from '@motorent/contracts/public-articles';
import { cookies, draftMode } from 'next/headers';
import { cache } from 'react';
import { z } from 'zod';
import type { Locale } from '~/config/i18n';
import { isPageEntry } from '~/lib/articles/page-entries';
import { ROUTES } from '~/config/routes';
import { KeyedLastGoodReader } from './keyed-last-good-reader';
import { LastGoodReader } from './last-good-reader';
import { PREVIEW_COOKIE } from './preview-cookie';
import { ApiNotFoundError, ApiUnavailableError, fetchPublic } from './public-api';
import { FRESH_FOR_MS, RETRY_AFTER_MS } from './site-data';

/** Each entry is read on its own (see readEntries), so one unreadable entry does not drop the list. */
const articleListSchema = z.object({ data: z.array(z.unknown()) });

const SKIPPED_ENTRY = 'Skipped an unreadable public article entry';

/**
 * The entries that parse, in order. An unreadable one is skipped with one warning that carries its
 * id (when it has one) and never its content.
 */
function readEntries(
  items: readonly unknown[],
  warn: (message: string) => void,
): PublicArticleEntry[] {
  const entries: PublicArticleEntry[] = [];
  for (const item of items) {
    const parsed = publicArticleEntrySchema.safeParse(item);
    if (parsed.success) {
      entries.push(parsed.data);
      continue;
    }
    const id = typeof item === 'object' && item !== null && 'id' in item ? item.id : undefined;
    warn(typeof id === 'string' ? `${SKIPPED_ENTRY}: ${id}` : SKIPPED_ENTRY);
  }
  return entries;
}

/** True once the api has answered the list at least once in this process. */
let articleListRead = false;

const articleEntriesReader = new LastGoodReader<PublicArticleEntry[]>({
  label: 'public articles',
  fallback: [],
  freshForMs: FRESH_FOR_MS,
  retryAfterMs: RETRY_AFTER_MS,
  read: async () => {
    const { data } = await fetchPublic('/articles', articleListSchema);
    articleListRead = true;
    return readEntries(data, (message) => console.warn(message));
  },
});

const articleReader = new KeyedLastGoodReader<PublicArticle>({
  label: 'public article',
  freshForMs: FRESH_FOR_MS,
  retryAfterMs: RETRY_AFTER_MS,
  isGone: (error) => error instanceof ApiNotFoundError,
});

/**
 * Every live tab of every article of every kind, in every language: the api's latest, or the last
 * good, or none.
 */
export function getArticleEntries(): Promise<PublicArticleEntry[]> {
  return articleEntriesReader.get();
}

/**
 * The list for the routes of articles: the same as getArticleEntries, but throws (the error page)
 * when the api has never answered, since "no articles" would then be a lie that shows as a 404. The
 * nav and the sitemap use getArticleEntries and show nothing instead.
 */
export async function getArticleEntriesOrThrow(): Promise<PublicArticleEntry[]> {
  const entries = await getArticleEntries();
  if (!articleListRead) throw new Error('Public articles unavailable and never read');
  return entries;
}

/** Every live tab of every guide, in every language: the api's latest, or the last good, or none. */
export async function getGuideEntries(): Promise<PublicArticleEntry[]> {
  return (await getArticleEntries()).filter((entry) => entry.kind === 'GUIDE');
}

/** The same as getGuideEntries, but throws (the error page) when the api has never answered. */
export async function getGuideEntriesOrThrow(): Promise<PublicArticleEntry[]> {
  return (await getArticleEntriesOrThrow()).filter((entry) => entry.kind === 'GUIDE');
}

/** The guides published in a language, the most recently published first. */
export function guideEntriesOf(
  entries: readonly PublicArticleEntry[],
  locale: Locale,
): PublicArticleEntry[] {
  return entries
    .filter((entry) => entry.locale === locale)
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

const articleKey = (id: string, locale: Locale) => `${id}:${locale}`;

/**
 * A live article in one language: the api's latest, or the last good. A 404 from the api (it is no
 * longer live) throws ApiNotFoundError for the page to answer 404; with no good answer yet and the
 * api failing it throws too, so the error page shows rather than a 404.
 */
export async function getArticle(id: string, locale: Locale): Promise<PublicArticle> {
  // Keep only the articles the list still has, so memory does not grow with every odd slug.
  const entries = await getArticleEntriesOrThrow();
  articleReader.retain(new Set(entries.map((entry) => articleKey(entry.id, entry.locale))));
  const article = await articleReader.get(articleKey(id, locale), () =>
    fetchPublic(`/articles/${encodeURIComponent(id)}/${locale}`, publicArticleSchema),
  );
  if (!article) throw new Error(`Public article ${id}/${locale} unavailable and never read`);
  return article;
}

export type GuideMatch = { entry: PublicArticleEntry } | { redirectTo: string } | null;

/**
 * The guide a slug names in a language: the slug on the web now first (even when another guide once
 * had it), then a former slug, which redirects to the slug now on the web; null when neither.
 */
export function findGuide(
  entries: readonly PublicArticleEntry[],
  locale: Locale,
  slug: string,
): GuideMatch {
  const ofLocale = guideEntriesOf(entries, locale);
  const current = ofLocale.find((entry) => entry.slug === slug);
  if (current) return { entry: current };
  const moved = ofLocale.find((entry) => entry.formerSlugs.includes(slug));
  return moved ? { redirectTo: ROUTES.guide(moved.slug) } : null;
}

export type LoadedGuide = { article: PublicArticle } | { redirectTo: string };

/**
 * What a guide page shows for a slug: the live article, a redirect for a former slug, or null (a
 * 404) for a slug that is not in the list (the api is not asked) or an article no longer live.
 * The one place the guide page reads its data.
 */
export async function loadGuide(locale: Locale, slug: string): Promise<LoadedGuide | null> {
  const match = findGuide(await getGuideEntriesOrThrow(), locale, slug);
  if (!match) return null;
  if ('redirectTo' in match) return match;
  try {
    return { article: await getArticle(match.entry.id, locale) };
  } catch (error) {
    if (error instanceof ApiNotFoundError) return null;
    throw error;
  }
}

const PREVIEW_READ_FAILED = 'Public api article preview unavailable';

/** What asking the api for a draft came to: the draft, a token it refuses, or no answer. */
export type PreviewRead =
  { status: 'found'; article: PublicArticle } | { status: 'invalid' } | { status: 'unavailable' };

/**
 * A draft the signed token names, read from the api every time (never cached: the draft changes as
 * it is edited). Tells a token the api refuses (404) from an api that did not answer.
 */
export async function readPreview(token: string): Promise<PreviewRead> {
  try {
    const article = await fetchPublic(
      `/article-previews/${encodeURIComponent(token)}`,
      publicArticleSchema,
    );
    return { status: 'found', article };
  } catch (error) {
    if (error instanceof ApiNotFoundError) return { status: 'invalid' };
    if (error instanceof ApiUnavailableError) {
      // A fixed message: the error's own text names the path, and the path carries the signed token.
      console.warn(PREVIEW_READ_FAILED);
      return { status: 'unavailable' };
    }
    throw error;
  }
}

/** The draft, or null for a token the api refuses and when the api fails (the page shows the live article). */
export async function getPreview(token: string): Promise<PublicArticle | null> {
  const read = await readPreview(token);
  return read.status === 'found' ? read.article : null;
}

/** One read of the draft per request, shared by the page and its metadata. */
const previewOfRequest = cache(getPreview);

/** The draft of this request: in draft mode with a preview cookie the api accepts; else null. */
async function draftOfRequest(): Promise<PublicArticle | null> {
  if (!(await draftMode()).isEnabled) return null;
  const token = (await cookies()).get(PREVIEW_COOKIE)?.value;
  return token ? previewOfRequest(token) : null;
}

/**
 * loadGuide, except that in draft mode with a preview cookie whose draft is this very guide (the
 * same language and slug) the draft is shown, even for a slug that is not live yet and even when
 * the guide list was never read. Any other case, including a failed preview read, is loadGuide.
 */
export async function loadGuideOrPreview(
  locale: Locale,
  slug: string,
): Promise<LoadedGuide | null> {
  const draft = await draftOfRequest();
  if (draft && draft.locale === locale && draft.slug === slug) return { article: draft };
  return loadGuide(locale, slug);
}

/** The entry of a site page in a language, or undefined when it is not published in it. */
export function findPageEntry(
  entries: readonly PublicArticleEntry[],
  page: SitePage,
  locale: Locale,
): PublicArticleEntry | undefined {
  return entries.find((entry) => isPageEntry(entry, page, locale));
}

/** The privacy page has a minimal version of its own, so its failures are never an error page. */
const PAGE_WITH_FALLBACK: SitePage = 'PRIVACY';

/**
 * A site page in a language: the live article, or null when the page is not published in that
 * language or the api says it is no longer live. When the api has not answered it throws (the error
 * page), except for the privacy page, which then gives null so the page shows its minimal text.
 */
export async function loadPage(page: SitePage, locale: Locale): Promise<PublicArticle | null> {
  let entries: PublicArticleEntry[];
  try {
    entries = await getArticleEntriesOrThrow();
  } catch (error) {
    if (page === PAGE_WITH_FALLBACK) return null;
    throw error;
  }
  const entry = findPageEntry(entries, page, locale);
  if (!entry) return null;
  try {
    return await getArticle(entry.id, locale);
  } catch (error) {
    if (error instanceof ApiNotFoundError || page === PAGE_WITH_FALLBACK) return null;
    throw error;
  }
}

/** loadPage, except that in draft mode the draft of this very page and language is shown. */
export async function loadPageOrPreview(
  page: SitePage,
  locale: Locale,
): Promise<PublicArticle | null> {
  const draft = await draftOfRequest();
  if (draft && draft.page === page && draft.locale === locale) return draft;
  return loadPage(page, locale);
}

const MODEL_DESCRIPTION_FAILED = 'Public api model description unavailable';

/**
 * The description of a bike model in a language, or null. It never throws: the bike page still has
 * its sentence built from the specs, so a failing api is one warning (with no address or token).
 * In draft mode the draft of this very model and language is shown.
 */
export async function loadModelDescription(
  modelSlug: string,
  locale: Locale,
): Promise<PublicArticle | null> {
  try {
    const draft = await draftOfRequest();
    if (
      draft &&
      draft.kind === 'MODEL' &&
      draft.modelSlug === modelSlug &&
      draft.locale === locale
    ) {
      return draft;
    }
    const entry = (await getArticleEntriesOrThrow()).find(
      (candidate) =>
        candidate.kind === 'MODEL' &&
        candidate.modelSlug === modelSlug &&
        candidate.locale === locale,
    );
    return entry ? await getArticle(entry.id, locale) : null;
  } catch (error) {
    if (error instanceof ApiNotFoundError) return null;
    console.warn(MODEL_DESCRIPTION_FAILED);
    return null;
  }
}
