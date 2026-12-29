import {
  BadRequestException,
  ConflictException,
  Logger,
  UnprocessableEntityException,
} from '@nestjs/common';
import {
  type Article,
  type ArticleListItem,
  type ArticleStatus,
  type ArticleTarget,
  type ArticleTranslation,
  ARTICLE_TAB_ORDER,
  type GuideDetails,
  type GuideTopic,
  SITE_PAGES,
  type SitePage,
} from '@motorent/contracts/articles';
import { ERROR_CODES } from '@motorent/contracts/errors';
import type { Prisma } from '../../generated/prisma/client';
import { parseStoredBody } from './stored-body';

/** A request deeper than this is no article body (the real ones nest about 25 levels). */
export const ARTICLE_REQUEST_MAX_DEPTH = 64;

/** What the api loads for one article: the tabs with their live version and last editor. */
export const ARTICLE_INCLUDE = {
  bikeModel: { select: { name: true } },
  translations: {
    include: {
      publishedVersion: { select: { number: true, slug: true, publishedAt: true } },
      updatedBy: { select: { id: true, displayName: true } },
    },
  },
} satisfies Prisma.ArticleInclude;

export type ArticleRow = Prisma.ArticleGetPayload<{ include: typeof ARTICLE_INCLUDE }>;
/** What the article list needs of each tab: everything it maps, and no body. */
export const ARTICLE_LIST_INCLUDE = {
  bikeModel: { select: { name: true } },
  translations: {
    select: {
      locale: true,
      title: true,
      revision: true,
      publishedRevision: true,
      viRevisionSeen: true,
      updatedAt: true,
      publishedVersion: { select: { number: true } },
    },
  },
} satisfies Prisma.ArticleInclude;

export type ArticleListRow = Prisma.ArticleGetPayload<{ include: typeof ARTICLE_LIST_INCLUDE }>;
type TranslationRow = ArticleRow['translations'][number];

/** DRAFT: never published; PUBLISHED: the draft is what is live; CHANGED: the draft moved on. */
export function translationStatus(t: {
  live: unknown;
  revision: number;
  publishedRevision: number | null;
}): ArticleStatus {
  if (t.live === null) return 'DRAFT';
  return t.revision === t.publishedRevision ? 'PUBLISHED' : 'CHANGED';
}

/** The Vietnamese text changed since this tab was last saved or its label dismissed. */
export function isStale(
  t: { locale: string; viRevisionSeen: number },
  viRevision: number,
): boolean {
  return t.locale !== 'vi' && t.viRevisionSeen < viRevision;
}

function tabIndex(locale: string): number {
  return ARTICLE_TAB_ORDER.findIndex((entry) => entry === locale);
}

function byTabOrder(a: { locale: string }, b: { locale: string }): number {
  return tabIndex(a.locale) - tabIndex(b.locale);
}

const logger = new Logger('Articles');

function toTranslation(
  row: TranslationRow,
  articleId: string,
  viRevision: number,
): ArticleTranslation {
  const live = row.publishedVersion
    ? {
        number: row.publishedVersion.number,
        slug: row.publishedVersion.slug,
        publishedAt: row.publishedVersion.publishedAt.toISOString(),
      }
    : null;
  const body = parseStoredBody(row.body);
  if (body === null) {
    // Ids only: the stored content is never written to the log.
    logger.warn(`Stored body no longer parses: article ${articleId}, locale ${row.locale}`);
  }
  return {
    locale: articleLocale(row.locale),
    title: row.title,
    slug: row.slug ?? '',
    description: row.description,
    body,
    revision: row.revision,
    backTranslation: row.backTranslation,
    backTranslationRevision: row.backTranslationRevision,
    status: translationStatus({
      live,
      revision: row.revision,
      publishedRevision: row.publishedRevision,
    }),
    stale: isStale(row, viRevision),
    live,
    updatedAt: row.updatedAt.toISOString(),
    updatedBy: row.updatedBy,
  };
}

function articleLocale(value: string): ArticleTranslation['locale'] {
  const known = ARTICLE_TAB_ORDER.find((locale) => locale === value);
  if (known === undefined) throw new Error(`Unknown article locale ${value}`);
  return known;
}

/** The target the row's kind, page and model id stand for; the CHECK on the table keeps them in step. */
export function toTarget(row: {
  id: string;
  kind: string;
  page: string | null;
  modelId: string | null;
}): ArticleTarget {
  if (row.kind === 'PAGE' && row.page !== null) {
    return { kind: 'PAGE', page: sitePage(row.page) };
  }
  if (row.kind === 'MODEL' && row.modelId !== null) return { kind: 'MODEL', modelId: row.modelId };
  if (row.kind === 'GUIDE') return { kind: 'GUIDE' };
  throw new Error(`Article ${row.id} has no target for its kind`);
}

function sitePage(value: string): SitePage {
  const known = SITE_PAGES.find((page) => page === value);
  if (known === undefined) throw new Error(`Unknown site page ${value}`);
  return known;
}

/** The topic and author of a guide; null for the other kinds, which have neither. */
export function toGuide(row: {
  kind: string;
  topic: GuideTopic | null;
  authorName: string;
}): GuideDetails | null {
  return row.kind === 'GUIDE' ? { topic: row.topic, authorName: row.authorName } : null;
}

export function toArticle(row: ArticleRow, viRevision: number): Article {
  return {
    id: row.id,
    target: toTarget(row),
    modelName: row.bikeModel?.name ?? null,
    guide: toGuide(row),
    viRevision,
    translations: [...row.translations]
      .sort(byTabOrder)
      .map((translation) => toTranslation(translation, row.id, viRevision)),
    createdAt: row.createdAt.toISOString(),
  };
}

export function toListItem(row: ArticleListRow): ArticleListItem {
  const translations = [...row.translations].sort(byTabOrder);
  const first = firstTitled(translations);
  const edited = [row.updatedAt, ...translations.map((t) => t.updatedAt)];
  return {
    id: row.id,
    target: toTarget(row),
    modelName: row.bikeModel?.name ?? null,
    title: first?.title ?? '',
    tabs: translations.map((t) => ({
      locale: articleLocale(t.locale),
      status: translationStatus({
        live: t.publishedVersion,
        revision: t.revision,
        publishedRevision: t.publishedRevision,
      }),
      stale: isStale(t, row.viRevision),
    })),
    updatedAt: new Date(Math.max(...edited.map((date) => date.getTime()))).toISOString(),
  };
}

/** The first tab in `ARTICLE_TAB_ORDER` that has a title; the first tab when none has. */
export function firstTitled<T extends { locale: string; title: string }>(
  tabs: readonly T[],
): T | undefined {
  const ordered = [...tabs].sort(byTabOrder);
  return ordered.find((t) => t.title.trim() !== '') ?? ordered[0];
}

/** The first of a body's photo ids, in reading order, that the web may show; null when none may. */
export function firstVisiblePhotoId(
  photoIds: readonly string[],
  visible: ReadonlySet<string>,
): string | null {
  return photoIds.find((id) => visible.has(id)) ?? null;
}

/**
 * What a non-Vietnamese save leaves in `viRevisionSeen`. A tab only counts as having seen the
 * Vietnamese text its form was loaded with (`seen`), never a newer one; no `seen` leaves it as is.
 */
export function seenAfterSave(
  stored: number | null,
  seen: number | undefined,
  current: number,
): number {
  if (stored === null) return Math.min(seen ?? current, current);
  if (seen === undefined) return stored;
  return Math.max(stored, Math.min(seen, current));
}

export function articleChanged(): ConflictException {
  return new ConflictException({
    code: ERROR_CODES.ARTICLE_CHANGED,
    message: 'Someone saved this tab since you opened it.',
  });
}

export function articleSlugTaken(): ConflictException {
  return new ConflictException({
    code: ERROR_CODES.CONFLICT_SLUG_TAKEN,
    message: 'Another article has this slug in this language.',
    errors: [{ field: 'slug', message: ERROR_CODES.CONFLICT_SLUG_TAKEN }],
  });
}

/** The page or the bike model already has its article. */
export function articleExists(): ConflictException {
  return new ConflictException({
    code: ERROR_CODES.CONFLICT_ARTICLE_EXISTS,
    message: 'This page or bike model already has an article.',
  });
}

/** A page or a model description has no address of its own, so a slug is refused. */
export function slugNotAllowed(): BadRequestException {
  return new BadRequestException({
    code: ERROR_CODES.VALIDATION_FAILED,
    errors: [{ field: 'slug', message: 'articleSlugNotAllowed' }],
  });
}

/** What stops a tab going on the web: a field and a stable code the screen translates. */
export interface Problem {
  field: string;
  message: string;
}

/** The refusal of a publish, and of a change that would leave the web with what cannot be published. */
export function notPublishable(problems: Problem[]): UnprocessableEntityException {
  return new UnprocessableEntityException({
    code: ERROR_CODES.ARTICLE_NOT_PUBLISHABLE,
    message: 'This tab cannot go on the web yet.',
    errors: problems,
  });
}

/** A topic and an author were sent for an article that is not a travel guide. */
export function guideOnly(): UnprocessableEntityException {
  return new UnprocessableEntityException({
    code: ERROR_CODES.VALIDATION_FAILED,
    errors: [{ field: 'topic', message: 'articleGuideOnly' }],
  });
}

/** A back translation was sent for a language that has none. */
export function backTranslationNotAllowed(): BadRequestException {
  return new BadRequestException({
    code: ERROR_CODES.VALIDATION_FAILED,
    errors: [{ field: 'backTranslation', message: 'articleBackTranslationNotAllowed' }],
  });
}

/** The body shows a photo that is not one of this article's photos. */
export function foreignPhoto(): BadRequestException {
  return new BadRequestException({
    code: ERROR_CODES.VALIDATION_FAILED,
    errors: [{ field: 'body', message: 'articlePhotoForeign' }],
  });
}
