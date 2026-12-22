import 'server-only';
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
import { ROUTES } from '~/config/routes';
import { KeyedLastGoodReader } from './keyed-last-good-reader';
import { LastGoodReader } from './last-good-reader';
import { PREVIEW_COOKIE } from './preview-cookie';
import { ApiNotFoundError, ApiUnavailableError, fetchPublic } from './public-api';
import { FRESH_FOR_MS, RETRY_AFTER_MS } from './site-data';

const guideListSchema = z.object({ data: z.array(publicArticleEntrySchema) });

/** True once the api has answered the list at least once in this process. */
let guideListRead = false;

const guideEntriesReader = new LastGoodReader<PublicArticleEntry[]>({
  label: 'public guides',
  fallback: [],
  freshForMs: FRESH_FOR_MS,
  retryAfterMs: RETRY_AFTER_MS,
  read: async () => {
    const { data } = await fetchPublic('/articles?kind=GUIDE', guideListSchema);
    guideListRead = true;
    return data;
  },
});

const articleReader = new KeyedLastGoodReader<PublicArticle>({
  label: 'public article',
  freshForMs: FRESH_FOR_MS,
  retryAfterMs: RETRY_AFTER_MS,
  isGone: (error) => error instanceof ApiNotFoundError,
});

/** Every live tab of every guide, in every language: the api's latest, or the last good, or none. */
export function getGuideEntries(): Promise<PublicArticleEntry[]> {
  return guideEntriesReader.get();
}

/**
 * The list for the guide routes: the same as getGuideEntries, but throws (the error page) when the
 * api has never answered, since "no guides" would then be a lie that shows as a 404. The nav and the
 * sitemap use getGuideEntries and show nothing instead.
 */
export async function getGuideEntriesOrThrow(): Promise<PublicArticleEntry[]> {
  const entries = await getGuideEntries();
  if (!guideListRead) throw new Error('Public guides unavailable and never read');
  return entries;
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
  const entries = await getGuideEntriesOrThrow();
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

/**
 * loadGuide, except that in draft mode with a preview cookie whose draft is this very guide (the
 * same language and slug) the draft is shown, even for a slug that is not live yet and even when
 * the guide list was never read. Any other case, including a failed preview read, is loadGuide.
 */
export async function loadGuideOrPreview(
  locale: Locale,
  slug: string,
): Promise<LoadedGuide | null> {
  if ((await draftMode()).isEnabled) {
    const token = (await cookies()).get(PREVIEW_COOKIE)?.value;
    const draft = token ? await previewOfRequest(token) : null;
    if (draft && draft.locale === locale && draft.slug === slug) return { article: draft };
  }
  return loadGuide(locale, slug);
}
