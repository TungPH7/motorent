import { Injectable } from '@nestjs/common';
import { bodyPhotoIds } from '@motorent/contracts/article-body';
import {
  ARTICLE_KIND_RULES,
  isBackTranslatedLocale,
  SITE_PAGES,
  type Article,
  type ArticleKind,
  type ArticleListItem,
  type ArticleTargets,
  CreateArticleRequest,
  PUBLISH_PROBLEM_CODES,
  type GuideDetails,
  type GuideTopic,
  SaveTranslationRequest,
} from '@motorent/contracts/articles';
import type { SiteLocale } from '@motorent/contracts/locales';
import { isDeepStrictEqual } from 'node:util';
import {
  isArticleTargetViolation,
  isSlugViolation,
  notFound,
} from '../../common/errors/http-errors';
import { PrismaService } from '../../database/prisma.service';
import { Prisma } from '../../generated/prisma/client';
import { AuditService } from '../audit/audit.service';
import {
  ARTICLE_INCLUDE,
  ARTICLE_LIST_INCLUDE,
  articleChanged,
  articleExists,
  articleSlugTaken,
  foreignPhoto,
  seenAfterSave,
  backTranslationNotAllowed,
  guideOnly,
  notPublishable,
  slugNotAllowed,
  toArticle,
  toListItem,
} from './articles.rules';

/** What a save records: a plain save, or the restore of an older version (spec §6.5). */
export type DraftSaveAction = 'ARTICLE_DRAFT_SAVED' | 'ARTICLE_RESTORED';

/** The draft Task 5's restore hands to the save path: the words of a version. */
export type DraftInput = SaveTranslationRequest;

@Injectable()
export class ArticlesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async create(actorId: string, input: CreateArticleRequest): Promise<Article> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const { target } = input;
        if (target.kind === 'MODEL') {
          const model = await tx.bikeModel.findUnique({
            where: { id: target.modelId },
            select: { id: true },
          });
          if (!model) throw notFound('No such bike model.');
        }
        const row = await tx.article.create({
          data: {
            kind: target.kind,
            page: target.kind === 'PAGE' ? target.page : null,
            modelId: target.kind === 'MODEL' ? target.modelId : null,
            createdById: actorId,
          },
          select: { id: true },
        });
        await this.audit.record(tx, {
          actorId,
          action: 'ARTICLE_CREATED',
          entityType: 'Article',
          entityId: row.id,
          before: null,
          after: { id: row.id, target, locale: input.locale },
        });
        return this.saveDraftIn(tx, actorId, row.id, input.locale, {
          ...input.draft,
          baseRevision: null,
        });
      });
    } catch (error) {
      if (isSlugViolation(error)) throw articleSlugTaken();
      if (isArticleTargetViolation(error)) throw articleExists();
      throw error;
    }
  }

  /** Every page and every model that can have an article, with the article it has, if any. */
  async targets(): Promise<ArticleTargets> {
    const [pages, models] = await Promise.all([
      this.prisma.article.findMany({
        where: { page: { not: null } },
        select: { id: true, page: true },
      }),
      this.prisma.bikeModel.findMany({
        where: { OR: [{ isActive: true }, { article: { isNot: null } }] },
        select: { id: true, name: true, isActive: true, article: { select: { id: true } } },
        orderBy: { name: 'asc' },
      }),
    ]);
    return {
      pages: SITE_PAGES.map((page) => ({
        page,
        articleId: pages.find((row) => row.page === page)?.id ?? null,
      })),
      models: models.map((model) => ({
        modelId: model.id,
        name: model.name,
        retired: !model.isActive,
        articleId: model.article?.id ?? null,
      })),
    };
  }

  async list(kind: ArticleKind | undefined): Promise<ArticleListItem[]> {
    const rows = await this.prisma.article.findMany({
      where: kind === undefined ? {} : { kind },
      include: ARTICLE_LIST_INCLUDE,
    });
    return rows.map(toListItem).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  async get(id: string): Promise<Article> {
    const row = await this.prisma.article.findUnique({ where: { id }, include: ARTICLE_INCLUDE });
    if (!row) throw notFound('No such article.');
    return toArticle(row, row.viRevision);
  }

  /** Saves one tab. A slug taken between the check and the write comes back as the same 409. */
  async saveDraft(
    actorId: string,
    articleId: string,
    locale: SiteLocale,
    input: DraftInput,
  ): Promise<Article> {
    try {
      return await this.prisma.$transaction((tx) =>
        this.saveDraftIn(tx, actorId, articleId, locale, input),
      );
    } catch (error) {
      if (isSlugViolation(error)) throw articleSlugTaken();
      throw error;
    }
  }

  /**
   * The one save path (also the restore of a version, inside the caller's transaction): locks the
   * article, checks `baseRevision`, the slug and the photos, bumps `revision` and `viRevision`, and
   * writes the audit row. A caller must turn a unique violation (P2002) into `articleSlugTaken()`
   * outside the transaction, as `saveDraft` does.
   */
  async saveDraftIn(
    tx: Prisma.TransactionClient,
    actorId: string,
    articleId: string,
    locale: SiteLocale,
    input: DraftInput,
    action: DraftSaveAction = 'ARTICLE_DRAFT_SAVED',
  ): Promise<Article> {
    const article = await lockArticle(tx, articleId);
    if (!article) throw notFound('No such article.');
    const current = await tx.articleTranslation.findUnique({
      where: { articleId_locale: { articleId, locale } },
    });
    if ((current?.revision ?? null) !== input.baseRevision) throw articleChanged();

    if (input.backTranslation !== undefined && !isBackTranslatedLocale(locale)) {
      throw backTranslationNotAllowed();
    }
    if (!ARTICLE_KIND_RULES[article.kind].slug && input.slug !== '') throw slugNotAllowed();
    await this.assertPhotosBelong(tx, articleId, input);
    await assertSlugFree(tx, article.kind, articleId, locale, input.slug);

    const body = JSON.parse(JSON.stringify(input.body)) as Prisma.InputJsonObject;
    const slug = input.slug === '' ? null : input.slug;
    const same =
      current !== null &&
      current.title === input.title &&
      current.slug === slug &&
      current.description === input.description &&
      isDeepStrictEqual(current.body, body);

    if (same && input.backTranslation !== undefined) {
      // Only the back translation is sent: it moves in place, at the current revision, so the
      // tab keeps its status and a saver holding this revision is not refused. A string always
      // re-confirms the text for this revision, even when it is the same string. The saver's
      // view of the Vietnamese text is recorded like in any other save (no revision bump).
      await tx.articleTranslation.update({
        where: { id: current.id },
        data: {
          viRevisionSeen: seenAfterSave(
            current.viRevisionSeen,
            input.seenViRevision,
            article.viRevision,
          ),
          updatedById: actorId,
          backTranslation: input.backTranslation,
          backTranslationRevision: input.backTranslation === null ? null : current.revision,
        },
      });
      await this.audit.record(tx, {
        actorId,
        action,
        entityType: 'Article',
        entityId: articleId,
        before: {
          locale,
          title: current.title,
          slug: current.slug ?? '',
          revision: current.revision,
        },
        after: {
          locale,
          title: input.title,
          slug: input.slug,
          revision: current.revision,
          backTranslation: input.backTranslation === null ? 'cleared' : 'set',
        },
      });
      return this.load(tx, articleId);
    }

    // A non-Vietnamese save has seen only the Vietnamese text its form was loaded with.
    const seenAfter =
      locale === 'vi'
        ? article.viRevision + (same ? 0 : 1)
        : seenAfterSave(current?.viRevisionSeen ?? null, input.seenViRevision, article.viRevision);

    if (same) {
      // Nothing to write but the label, up to the Vietnamese text the saver had seen.
      if (locale !== 'vi' && current.viRevisionSeen !== seenAfter) {
        await tx.articleTranslation.update({
          where: { id: current.id },
          data: { viRevisionSeen: seenAfter },
        });
      }
      return this.load(tx, articleId);
    }

    const viRevision = locale === 'vi' ? article.viRevision + 1 : article.viRevision;
    if (locale === 'vi') {
      await tx.article.update({ where: { id: articleId }, data: { viRevision } });
    } else {
      await tx.article.update({ where: { id: articleId }, data: {} });
    }
    const revision = (current?.revision ?? 0) + 1;
    const data = {
      title: input.title,
      slug,
      description: input.description,
      body,
      revision,
      viRevisionSeen: seenAfter,
      updatedById: actorId,
      // Absent keeps both columns; a string is written for this very revision; null clears.
      ...(input.backTranslation === undefined
        ? {}
        : {
            backTranslation: input.backTranslation,
            backTranslationRevision: input.backTranslation === null ? null : revision,
          }),
    };
    await tx.articleTranslation.upsert({
      where: { articleId_locale: { articleId, locale } },
      create: { ...data, articleId, kind: article.kind, locale },
      update: data,
    });
    await this.audit.record(tx, {
      actorId,
      action,
      entityType: 'Article',
      entityId: articleId,
      before:
        current === null
          ? null
          : { locale, title: current.title, slug: current.slug ?? '', revision: current.revision },
      // Only a summary of the back translation: the text itself is never logged.
      after: {
        locale,
        title: input.title,
        slug: input.slug,
        revision,
        ...(input.backTranslation === undefined
          ? {}
          : { backTranslation: input.backTranslation === null ? 'cleared' : 'set' }),
      },
    });
    return this.load(tx, articleId);
  }

  /**
   * The topic and author of a guide. They belong to the article, not to a version, so a change shows
   * on the web at once: only who may publish gets here. A guide with a language on the web keeps a
   * topic. Nothing is written when nothing changes.
   */
  setGuide(actorId: string, articleId: string, details: GuideDetails): Promise<Article> {
    return this.prisma.$transaction(async (tx) => {
      const article = await lockArticle(tx, articleId);
      if (!article) throw notFound('No such article.');
      if (article.kind !== 'GUIDE') throw guideOnly();
      if (details.topic === null) {
        const live = await tx.articleTranslation.count({
          where: { articleId, publishedVersionId: { not: null } },
        });
        if (live > 0) {
          throw notPublishable([{ field: 'topic', message: PUBLISH_PROBLEM_CODES.TOPIC_REQUIRED }]);
        }
      }
      const before = { topic: article.topic, authorName: article.authorName };
      if (isDeepStrictEqual(before, details)) return this.load(tx, articleId);
      await tx.article.update({ where: { id: articleId }, data: details });
      await this.audit.record(tx, {
        actorId,
        action: 'ARTICLE_GUIDE_SET',
        entityType: 'Article',
        entityId: articleId,
        before,
        after: { topic: details.topic, authorName: details.authorName },
      });
      return this.load(tx, articleId);
    });
  }

  /** Owner only: this tab's label goes away, the Vietnamese text having changed in a small way. */
  dismissStale(actorId: string, articleId: string, locale: SiteLocale): Promise<Article> {
    return this.prisma.$transaction(async (tx) => {
      const article = await lockArticle(tx, articleId);
      if (!article) throw notFound('No such article.');
      const tab = await tx.articleTranslation.findUnique({
        where: { articleId_locale: { articleId, locale } },
      });
      if (!tab) throw notFound('No such tab.');
      await tx.articleTranslation.update({
        where: { id: tab.id },
        data: { viRevisionSeen: article.viRevision },
      });
      await this.audit.record(tx, {
        actorId,
        action: 'ARTICLE_STALE_DISMISSED',
        entityType: 'Article',
        entityId: articleId,
        before: { locale, viRevisionSeen: tab.viRevisionSeen },
        after: { locale, viRevisionSeen: article.viRevision },
      });
      return this.load(tx, articleId);
    });
  }

  private async load(tx: Prisma.TransactionClient, id: string): Promise<Article> {
    const row = await tx.article.findUniqueOrThrow({ where: { id }, include: ARTICLE_INCLUDE });
    return toArticle(row, row.viRevision);
  }

  /** Every photo in the body is a photo of this article (hidden ones and numbers wait for publish). */
  private async assertPhotosBelong(
    tx: Prisma.TransactionClient,
    articleId: string,
    input: DraftInput,
  ): Promise<void> {
    const ids = bodyPhotoIds(input.body);
    if (ids.length === 0) return;
    const found = await tx.photo.count({
      where: { id: { in: ids }, ownerType: 'ARTICLE', ownerId: articleId },
    });
    if (found !== ids.length) throw foreignPhoto();
  }
}

/** Locks the article row so two saves of its tabs, and its Vietnamese counter, never interleave. */
export async function lockArticle(
  tx: Prisma.TransactionClient,
  id: string,
): Promise<{
  kind: ArticleKind;
  page: string | null;
  modelId: string | null;
  viRevision: number;
  topic: GuideTopic | null;
  authorName: string;
} | null> {
  const rows = await tx.$queryRaw<
    {
      kind: ArticleKind;
      page: string | null;
      model_id: string | null;
      vi_revision: number;
      topic: GuideTopic | null;
      author_name: string;
    }[]
  >(Prisma.sql`
    SELECT kind, page, model_id, vi_revision, topic, author_name
    FROM articles WHERE id = ${id} FOR UPDATE`);
  const row = rows[0];
  return row
    ? {
        kind: row.kind,
        page: row.page,
        modelId: row.model_id,
        viRevision: row.vi_revision,
        topic: row.topic,
        authorName: row.author_name,
      }
    : null;
}

/**
 * A slug is free when no other tab of the same kind and language has it as a draft or on the web.
 * The unique index is the last guard against two saves racing past this check.
 */
async function assertSlugFree(
  tx: Prisma.TransactionClient,
  kind: ArticleKind,
  articleId: string,
  locale: string,
  slug: string,
): Promise<void> {
  if (slug === '') return;
  const other = await tx.articleTranslation.findFirst({
    where: {
      kind,
      locale,
      NOT: { articleId },
      OR: [{ slug }, { publishedSlug: slug }],
    },
    select: { id: true },
  });
  if (other) throw articleSlugTaken();
}
