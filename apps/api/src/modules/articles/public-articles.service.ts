import { Injectable, InternalServerErrorException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { bodyPhotoIds, bodyShopValueRefs } from '@motorent/contracts/article-body';
import {
  articleLocaleSchema,
  sitePageSchema,
  type ArticleKind,
} from '@motorent/contracts/articles';
import { ERROR_CODES } from '@motorent/contracts/errors';
import { entityIdSchema } from '@motorent/contracts/ids';
import type { SiteLocale } from '@motorent/contracts/locales';
import type { PublicArticle, PublicArticleEntry } from '@motorent/contracts/public-articles';
import type { PublicImage } from '@motorent/contracts/public-site';
import { readingMinutes } from '@motorent/contracts/reading-time';
import { shopValueId, type ShopValue } from '@motorent/contracts/shop-values';
import { Clock } from '../../common/clock/clock';
import { notFound } from '../../common/errors/http-errors';
import { LISTED_MODEL } from '../../common/listed-model';
import { PrismaService } from '../../database/prisma.service';
import type { Prisma } from '../../generated/prisma/client';
import { StorageService } from '../storage/storage.service';
import { firstVisiblePhotoId } from './articles.rules';
import { parseStoredBody } from './stored-body';
import { verifyPreviewToken } from './preview-token';
import { ShopValuesService } from './shop-values.service';

/**
 * What an entry reads of its article: the page it fills, the slug of the model it describes, and a
 * guide's topic and author.
 */
const ARTICLE_ENTRY_SELECT = {
  page: true,
  topic: true,
  authorName: true,
  bikeModel: { select: { slug: true } },
} satisfies Prisma.ArticleSelect;

/**
 * What may be on the web: every guide and page, and a model description only while its model is
 * listed on the site, by the same condition as `/public/bike-models`.
 */
const ON_THE_WEB = {
  publishedVersionId: { not: null },
  OR: [{ kind: { not: 'MODEL' } }, { article: { bikeModel: LISTED_MODEL } }],
} satisfies Prisma.ArticleTranslationWhereInput;

/**
 * Which of an article's photos may be on the web, for its body and its cover alike; the query
 * adds the article that must own them.
 */
const PHOTO_ON_THE_WEB = {
  ownerType: 'ARTICLE',
  hidden: false,
} satisfies Prisma.PhotoWhereInput;

/** A tab with the version that is on the web for it. */
const LIVE_TAB_INCLUDE = {
  publishedVersion: true,
  article: { select: ARTICLE_ENTRY_SELECT },
} satisfies Prisma.ArticleTranslationInclude;

type LiveTab = Prisma.ArticleTranslationGetPayload<{ include: typeof LIVE_TAB_INCLUDE }>;

/** The tabs on the web have a version; the type says so once the query has filtered. */
type LiveRow = LiveTab & { publishedVersion: NonNullable<LiveTab['publishedVersion']> };

/** What the versions of one tab say: every address it had, and when it first went on the web. */
interface TabHistory {
  slugs: string[];
  firstPublishedAt: Date | null;
}

const NO_HISTORY: TabHistory = { slugs: [], firstPublishedAt: null };

/** What a listed guide takes from the body of its live version. */
interface GuideExtras {
  cover: PublicImage | null;
  readingMinutes: number | null;
}

const isLive = (tab: LiveTab): tab is LiveRow => tab.publishedVersion !== null;

/**
 * What the list reads of a tab: its ids, kind, language and address, and the version fields an
 * entry shows. A `select`, not an `include`: an include would also load the tab's draft body.
 */
const LISTED_TAB_SELECT = {
  articleId: true,
  kind: true,
  locale: true,
  publishedSlug: true,
  article: { select: ARTICLE_ENTRY_SELECT },
  publishedVersion: {
    select: { id: true, slug: true, title: true, description: true, publishedAt: true },
  },
} satisfies Prisma.ArticleTranslationSelect;

type ListedTab = Prisma.ArticleTranslationGetPayload<{ select: typeof LISTED_TAB_SELECT }>;

/** A listed tab with its version; a full `LiveRow` fits too. */
type ListedRow = ListedTab & { publishedVersion: NonNullable<ListedTab['publishedVersion']> };

const isListed = (tab: ListedTab): tab is ListedRow => tab.publishedVersion !== null;

/** What the public site reads: published tabs only, never a private field (spec §6.5). */
@Injectable()
export class PublicArticlesService {
  private readonly logger = new Logger(PublicArticlesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly shopValues: ShopValuesService,
    private readonly config: ConfigService,
    private readonly clock: Clock,
  ) {}

  /**
   * One entry per tab on the web, from the version on the web. The number of queries does not grow
   * with the number of entries.
   */
  async list(kind: ArticleKind | undefined): Promise<{ data: PublicArticleEntry[] }> {
    const rows = await this.prisma.articleTranslation.findMany({
      where: { ...ON_THE_WEB, ...(kind === undefined ? {} : { kind }) },
      select: LISTED_TAB_SELECT,
      orderBy: [{ kind: 'asc' }, { locale: 'asc' }, { publishedSlug: 'asc' }, { articleId: 'asc' }],
    });
    const live = rows.filter(isListed);
    const taken = slugSet(live);
    const [history, guides] = await Promise.all([this.histories(live), this.guideExtras(live)]);
    return {
      data: live.map((tab) => ({
        ...this.entry(tab, live, taken, history),
        ...guides.get(tab.publishedVersion.id),
      })),
    };
  }

  /** The tab as it is on the web; a tab not on the web, or an address that cannot be one, is 404. */
  async get(id: string, locale: string): Promise<PublicArticle> {
    const parsedId = entityIdSchema.safeParse(id);
    const parsedLocale = articleLocaleSchema.safeParse(locale);
    if (!parsedId.success || !parsedLocale.success) throw notFound('No such article.');
    const tabs = await this.liveTabsOfArticle(parsedId.data);
    const tab = tabs.find((candidate) => candidate.locale === parsedLocale.data);
    if (!tab) throw notFound('No such article.');
    const taken = await this.slugsOnWebLike(tab);
    const history = await this.histories([tab]);
    return this.full(
      this.entry(tab, tabs, taken, history),
      tab.publishedVersion.body,
      tab.articleId,
      false,
    );
  }

  /** The draft a valid, unexpired token opens. Its `publishedAt` is when the draft last changed. */
  async preview(token: string): Promise<PublicArticle> {
    const claims = verifyPreviewToken(
      token,
      this.config.getOrThrow<string>('JWT_ACCESS_SECRET'),
      this.clock.now(),
    );
    if (!claims) throw notFound('No such preview.');
    const draft = await this.prisma.articleTranslation.findUnique({
      where: { articleId_locale: { articleId: claims.articleId, locale: claims.locale } },
    });
    if (!draft) throw notFound('No such preview.');
    const [tabs, article, history] = await Promise.all([
      this.liveTabsOfArticle(draft.articleId),
      this.prisma.article.findUniqueOrThrow({
        where: { id: draft.articleId },
        select: ARTICLE_ENTRY_SELECT,
      }),
      this.histories([draft]),
    ]);
    const entry: PublicArticleEntry = {
      id: draft.articleId,
      kind: draft.kind,
      locale: claims.locale,
      ...entryTarget(article),
      slug: draft.slug ?? '',
      title: draft.title,
      description: draft.description,
      publishedAt: draft.updatedAt.toISOString(),
      formerSlugs: [],
      alternates: alternatesOf(tabs),
      cover: null,
      firstPublishedAt: history.get(tabKey(draft))?.firstPublishedAt?.toISOString() ?? null,
      readingMinutes: null,
    };
    return this.full(entry, draft.body, draft.articleId, true);
  }

  private liveTabsOfArticle(articleId: string): Promise<LiveRow[]> {
    return this.prisma.articleTranslation
      .findMany({
        where: { ...ON_THE_WEB, articleId },
        include: LIVE_TAB_INCLUDE,
      })
      .then((rows) => rows.filter(isLive));
  }

  /**
   * Every slug each given tab's article ever published in the tab's language, and the day of its
   * first version there, read in one query. A slug appears once however many versions carry it, so
   * the answer does not grow with every republish of an unchanged address.
   */
  private async histories(
    tabs: readonly { articleId: string; locale: string }[],
  ): Promise<Map<string, TabHistory>> {
    const histories = new Map<string, TabHistory>();
    if (tabs.length === 0) return histories;
    const rows = await this.prisma.articleVersion.groupBy({
      by: ['articleId', 'locale', 'slug'],
      where: { OR: tabs.map((tab) => ({ articleId: tab.articleId, locale: tab.locale })) },
      _min: { publishedAt: true },
    });
    for (const row of rows) {
      const { slugs, firstPublishedAt } = histories.get(tabKey(row)) ?? NO_HISTORY;
      histories.set(tabKey(row), {
        slugs: [...slugs, row.slug],
        firstPublishedAt: earlier(firstPublishedAt, row._min.publishedAt),
      });
    }
    return histories;
  }

  /**
   * The cover and reading time of each listed guide, by version id: one read of the guides' bodies,
   * then one of their photos. A body that no longer parses gives neither, not a failed list.
   */
  private async guideExtras(tabs: readonly ListedRow[]): Promise<Map<string, GuideExtras>> {
    const extras = new Map<string, GuideExtras>();
    const guides = tabs.filter((tab) => tab.kind === 'GUIDE');
    if (guides.length === 0) return extras;
    const versions = await this.prisma.articleVersion.findMany({
      where: { id: { in: guides.map((tab) => tab.publishedVersion.id) } },
      select: { id: true, articleId: true, body: true },
    });
    const bodies = versions.map(({ id, articleId, body }) => {
      const parsed = parseStoredBody(body);
      if (parsed) {
        extras.set(id, { cover: null, readingMinutes: readingMinutes(parsed) });
      } else {
        this.logger.warn(`Stored body of article ${articleId} does not match the body schema.`);
      }
      return { id, articleId, photoIds: parsed ? bodyPhotoIds(parsed) : [] };
    });
    const photoIds = bodies.flatMap((body) => body.photoIds);
    if (photoIds.length === 0) return extras;
    const photos = await this.prisma.photo.findMany({
      where: {
        ...PHOTO_ON_THE_WEB,
        id: { in: photoIds },
        ownerId: { in: bodies.map((body) => body.articleId) },
      },
    });
    const byId = new Map(photos.map((photo) => [photo.id, photo]));
    for (const body of bodies) {
      const own = photos.filter((photo) => photo.ownerId === body.articleId);
      const coverId = firstVisiblePhotoId(body.photoIds, new Set(own.map((photo) => photo.id)));
      const cover = coverId === null ? undefined : byId.get(coverId);
      const extra = extras.get(body.id);
      if (cover && extra) extra.cover = this.image(cover);
    }
    return extras;
  }

  private image(photo: {
    storageKey: string;
    width: number | null;
    height: number | null;
  }): PublicImage {
    return {
      url: this.storage.publicUrl(photo.storageKey),
      width: photo.width,
      height: photo.height,
    };
  }

  /** The slugs on the web in this tab's kind and language, other tabs' included. */
  private async slugsOnWebLike(tab: LiveRow): Promise<Map<string, Set<string>>> {
    const rows = await this.prisma.articleTranslation.findMany({
      where: { kind: tab.kind, locale: tab.locale, publishedSlug: { not: null } },
      select: { kind: true, locale: true, publishedSlug: true },
    });
    return slugSet(rows);
  }

  private entry(
    tab: ListedRow,
    siblings: readonly ListedRow[],
    taken: Map<string, Set<string>>,
    history: Map<string, TabHistory>,
  ): PublicArticleEntry {
    const version = tab.publishedVersion;
    const takenHere = taken.get(groupKey(tab)) ?? new Set<string>();
    const { slugs, firstPublishedAt } = history.get(tabKey(tab)) ?? NO_HISTORY;
    const former = slugs.filter(
      (slug) => slug !== '' && slug !== version.slug && !takenHere.has(slug),
    );
    return {
      id: tab.articleId,
      kind: tab.kind,
      locale: articleLocaleSchema.parse(tab.locale),
      ...entryTarget(tab.article),
      slug: version.slug,
      title: version.title,
      description: version.description,
      publishedAt: version.publishedAt.toISOString(),
      formerSlugs: [...new Set(former)].sort(),
      alternates: alternatesOf(siblings.filter((other) => other.articleId === tab.articleId)),
      cover: null,
      firstPublishedAt: firstPublishedAt?.toISOString() ?? null,
      readingMinutes: null,
    };
  }

  /** Adds the body, its photos, its cover, reading time and numbers (read now) to an entry. */
  private async full(
    entry: PublicArticleEntry,
    rawBody: unknown,
    articleId: string,
    preview: boolean,
  ): Promise<PublicArticle> {
    const body = parseStoredBody(rawBody);
    if (!body) {
      this.logger.warn(
        `Stored body of article ${articleId} (${entry.locale}) does not match the body schema.`,
      );
      throw new InternalServerErrorException({
        code: ERROR_CODES.INTERNAL_ERROR,
        message: 'This article cannot be shown right now.',
      });
    }
    const photoIds = bodyPhotoIds(body);
    const refs = bodyShopValueRefs(body);
    const [photoRows, values] = await Promise.all([
      photoIds.length === 0
        ? []
        : this.prisma.photo.findMany({
            where: { ...PHOTO_ON_THE_WEB, id: { in: photoIds }, ownerId: articleId },
          }),
      refs.length === 0 ? new Map<string, ShopValue>() : this.shopValues.resolve(refs),
    ]);
    const photos = Object.fromEntries(photoRows.map((photo) => [photo.id, this.image(photo)]));
    const coverId =
      entry.kind === 'GUIDE' ? firstVisiblePhotoId(photoIds, new Set(Object.keys(photos))) : null;
    return {
      ...entry,
      cover: coverId === null ? null : (photos[coverId] ?? null),
      readingMinutes: entry.kind === 'GUIDE' ? readingMinutes(body) : null,
      body,
      photos,
      shopValues: Object.fromEntries(
        refs.map((ref) => [shopValueId(ref), values.get(shopValueId(ref)) ?? null]),
      ),
      preview,
    };
  }
}

/**
 * What an entry takes from its article: the page and the model slug, each null when the kind does
 * not have it, and a guide's topic and author.
 */
function entryTarget(article: {
  page: string | null;
  bikeModel: { slug: string } | null;
  topic: PublicArticleEntry['topic'];
  authorName: string;
}): Pick<PublicArticleEntry, 'page' | 'modelSlug' | 'topic' | 'authorName'> {
  return {
    topic: article.topic,
    authorName: article.authorName,
    page: article.page === null ? null : sitePageSchema.parse(article.page),
    modelSlug: article.bikeModel?.slug ?? null,
  };
}

/** The slug of each tab of one article that is on the web, by language. */
function alternatesOf(tabs: readonly ListedRow[]): PublicArticleEntry['alternates'] {
  const alternates: PublicArticleEntry['alternates'] = {};
  for (const tab of tabs) {
    const locale: SiteLocale = articleLocaleSchema.parse(tab.locale);
    alternates[locale] = tab.publishedVersion.slug;
  }
  return alternates;
}

const tabKey = (tab: { articleId: string; locale: string }): string =>
  `${tab.articleId}:${tab.locale}`;

/** The earlier of two days, either of which may be missing. */
function earlier(a: Date | null, b: Date | null): Date | null {
  if (a === null) return b;
  return b === null || a <= b ? a : b;
}

const groupKey = (tab: { kind: string; locale: string }): string => `${tab.kind}:${tab.locale}`;

function slugSet(
  rows: readonly { kind: string; locale: string; publishedSlug: string | null }[],
): Map<string, Set<string>> {
  const groups = new Map<string, Set<string>>();
  for (const row of rows) {
    if (row.publishedSlug === null) continue;
    const key = groupKey(row);
    const set = groups.get(key) ?? new Set<string>();
    set.add(row.publishedSlug);
    groups.set(key, set);
  }
  return groups;
}
