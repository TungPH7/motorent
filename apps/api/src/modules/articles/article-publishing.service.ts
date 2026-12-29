import {
  HttpException,
  HttpStatus,
  Injectable,
  InternalServerErrorException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  bodyPhotoIds,
  bodyShopValueRefs,
  type ArticleBody,
} from '@motorent/contracts/article-body';
import {
  ARTICLE_KIND_RULES,
  PREVIEW_TOKEN_TTL_MS,
  PUBLISH_PROBLEM_CODES,
  publishProblems,
  type Article,
  type ArticleKind,
  type ArticleVersion,
  type PreviewResponse,
} from '@motorent/contracts/articles';
import { ERROR_CODES } from '@motorent/contracts/errors';
import type { SiteLocale } from '@motorent/contracts/locales';
import { shopValueId } from '@motorent/contracts/shop-values';
import { isSlugViolation, notFound } from '../../common/errors/http-errors';
import { PrismaService } from '../../database/prisma.service';
import { Prisma } from '../../generated/prisma/client';
import { AuditService } from '../audit/audit.service';
import { articleChanged, articleSlugTaken, toGuide, toTarget } from './articles.rules';
import { ArticlesService, lockArticle } from './articles.service';
import { parseStoredBody } from './stored-body';
import { signPreviewToken } from './preview-token';
import { ShopValuesService } from './shop-values.service';

/** What stops a tab going on the web: a field and a stable code the screen translates. */
interface Problem {
  field: string;
  message: string;
}

/** Publishing a tab as a version, taking it down, restoring a version, and the preview link. */
@Injectable()
export class ArticlePublishingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly articles: ArticlesService,
    private readonly shopValues: ShopValuesService,
    private readonly config: ConfigService,
  ) {}

  /** Puts the draft on the web as the next version, when `revision` is still the draft's. */
  async publish(
    actorId: string,
    articleId: string,
    locale: SiteLocale,
    revision: number,
  ): Promise<Article> {
    try {
      await this.prisma.$transaction(async (tx) => {
        const article = await lockArticle(tx, articleId);
        if (!article) throw notFound('No such article.');
        const tab = await tx.articleTranslation.findUnique({
          where: { articleId_locale: { articleId, locale } },
        });
        if (!tab) throw notFound('No such tab.');
        if (tab.revision !== revision) throw articleChanged();
        // Already on the web as this revision (a double click, a retry): nothing to add.
        if (tab.publishedVersionId !== null && tab.publishedRevision === revision) return;

        const body = parseStoredBody(tab.body);
        if (!body)
          throw notPublishable([{ field: 'body', message: PUBLISH_PROBLEM_CODES.INVALID }]);
        const target = toTarget({ id: articleId, ...article });
        // A page or a model description has no slug: its version keeps '' and the tab no live slug.
        const slug = tab.slug ?? '';
        const problems: Problem[] = publishProblems(
          { title: tab.title, slug, description: tab.description, body },
          target,
          toGuide(article),
        ).map((problem) => ({ field: problem.field, message: problem.code }));
        problems.push(...(await this.bodyProblems(tx, articleId, body)));
        if (
          target.kind === 'GUIDE' &&
          slug !== '' &&
          (await slugOnWebElsewhere(tx, article.kind, articleId, locale, slug))
        ) {
          problems.push({ field: 'slug', message: ERROR_CODES.CONFLICT_SLUG_TAKEN });
        }
        if (problems.length > 0) throw notPublishable(problems);

        const last = await tx.articleVersion.aggregate({
          where: { articleId, locale },
          _max: { number: true },
        });
        const number = (last._max.number ?? 0) + 1;
        const version = await tx.articleVersion.create({
          data: {
            articleId,
            locale,
            number,
            title: tab.title,
            slug,
            description: tab.description,
            body: JSON.parse(JSON.stringify(body)) as Prisma.InputJsonObject,
            publishedById: actorId,
          },
        });
        await tx.articleTranslation.update({
          where: { id: tab.id },
          data: {
            publishedVersionId: version.id,
            publishedSlug: slug === '' ? null : slug,
            publishedRevision: tab.revision,
          },
        });
        await this.audit.record(tx, {
          actorId,
          action: 'ARTICLE_PUBLISHED',
          entityType: 'Article',
          entityId: articleId,
          before: null,
          after: { locale, number, slug, revision: tab.revision },
        });
      });
    } catch (error) {
      if (isSlugViolation(error)) throw articleSlugTaken();
      throw error;
    }
    return this.articles.get(articleId);
  }

  /** Takes the tab off the web; the draft and every version stay. A tab not on the web stays as is. */
  async unpublish(actorId: string, articleId: string, locale: SiteLocale): Promise<Article> {
    await this.prisma.$transaction(async (tx) => {
      if (!(await lockArticle(tx, articleId))) throw notFound('No such article.');
      const tab = await tx.articleTranslation.findUnique({
        where: { articleId_locale: { articleId, locale } },
        include: { publishedVersion: { select: { number: true } } },
      });
      if (!tab) throw notFound('No such tab.');
      if (tab.publishedVersionId === null) return;
      await tx.articleTranslation.update({
        where: { id: tab.id },
        data: { publishedVersionId: null, publishedSlug: null, publishedRevision: null },
      });
      await this.audit.record(tx, {
        actorId,
        action: 'ARTICLE_UNPUBLISHED',
        entityType: 'Article',
        entityId: articleId,
        before: {
          locale,
          number: tab.publishedVersion?.number ?? null,
          slug: tab.publishedSlug,
        },
        after: null,
      });
    });
    return this.articles.get(articleId);
  }

  /** The versions of a tab, newest first. */
  async versions(articleId: string, locale: SiteLocale): Promise<ArticleVersion[]> {
    const article = await this.prisma.article.findUnique({
      where: { id: articleId },
      select: { id: true },
    });
    if (!article) throw notFound('No such article.');
    const tab = await this.prisma.articleTranslation.findUnique({
      where: { articleId_locale: { articleId, locale } },
      select: { publishedVersionId: true },
    });
    const rows = await this.prisma.articleVersion.findMany({
      where: { articleId, locale },
      orderBy: { number: 'desc' },
      include: { publishedBy: { select: { id: true, displayName: true } } },
    });
    return rows.map((row) => ({
      number: row.number,
      title: row.title,
      slug: row.slug,
      publishedAt: row.publishedAt.toISOString(),
      publishedBy: row.publishedBy,
      live: row.id === tab?.publishedVersionId,
    }));
  }

  /** Copies a version into the draft, by the rules of any save (revision, slug, Vietnamese counter). */
  async restore(
    actorId: string,
    articleId: string,
    locale: SiteLocale,
    number: number,
    baseRevision: number,
  ): Promise<Article> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const version = await tx.articleVersion.findUnique({
          where: { articleId_locale_number: { articleId, locale, number } },
        });
        if (!version) throw notFound('No such version.');
        return this.articles.saveDraftIn(
          tx,
          actorId,
          articleId,
          locale,
          {
            baseRevision,
            title: version.title,
            slug: version.slug,
            description: version.description,
            body: restorableBody(version.body),
          },
          'ARTICLE_RESTORED',
        );
      });
    } catch (error) {
      if (isSlugViolation(error)) throw articleSlugTaken();
      throw error;
    }
  }

  /** A signed link that opens the draft on the site for an hour. */
  async preview(articleId: string, locale: SiteLocale): Promise<PreviewResponse> {
    const tab = await this.prisma.articleTranslation.findUnique({
      where: { articleId_locale: { articleId, locale } },
      select: { kind: true, title: true, slug: true },
    });
    if (!tab) throw notFound('No such tab.');
    const rules = ARTICLE_KIND_RULES[tab.kind];
    const missing: Problem[] = [];
    if (rules.title && tab.title.trim() === '')
      missing.push({ field: 'title', message: PUBLISH_PROBLEM_CODES.REQUIRED });
    if (rules.slug && (tab.slug === null || tab.slug === ''))
      missing.push({ field: 'slug', message: PUBLISH_PROBLEM_CODES.REQUIRED });
    if (missing.length > 0) {
      throw new UnprocessableEntityException({
        code: ERROR_CODES.VALIDATION_FAILED,
        message: 'This draft lacks what a preview needs.',
        errors: missing,
      });
    }
    const site = (this.config.get<string>('SITE_URL') ?? '').replace(/\/+$/, '');
    if (site === '') {
      throw new HttpException(
        { code: ERROR_CODES.PREVIEW_UNAVAILABLE, message: 'The site address is not set.' },
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }
    const expiresAt = new Date(Date.now() + PREVIEW_TOKEN_TTL_MS);
    const token = signPreviewToken(
      { articleId, locale, expiresAt },
      this.config.getOrThrow<string>('JWT_ACCESS_SECRET'),
    );
    return {
      url: `${site}/api/preview?token=${encodeURIComponent(token)}`,
      expiresAt: expiresAt.toISOString(),
    };
  }

  /** The checks of a body that need the database: its photos and its numbers from A2. */
  private async bodyProblems(
    tx: Prisma.TransactionClient,
    articleId: string,
    body: ArticleBody,
  ): Promise<Problem[]> {
    const problems: Problem[] = [];
    const photoIds = bodyPhotoIds(body);
    if (photoIds.length > 0) {
      const found = await tx.photo.count({
        where: { id: { in: photoIds }, ownerType: 'ARTICLE', ownerId: articleId, hidden: false },
      });
      if (found !== photoIds.length)
        problems.push({ field: 'body', message: PUBLISH_PROBLEM_CODES.PHOTO_MISSING });
    }
    const refs = bodyShopValueRefs(body);
    if (refs.length > 0) {
      const values = await this.shopValues.resolve(refs);
      if (refs.some((ref) => !values.has(shopValueId(ref)))) {
        problems.push({ field: 'body', message: PUBLISH_PROBLEM_CODES.SHOP_VALUE_MISSING });
      }
    }
    return problems;
  }
}

/** A version's body was valid when published; one that no longer is cannot be copied back. */
function restorableBody(raw: unknown): ArticleBody {
  const body = parseStoredBody(raw);
  if (!body) {
    throw new InternalServerErrorException({
      code: ERROR_CODES.INTERNAL_ERROR,
      message: 'This version cannot be restored right now.',
    });
  }
  return body;
}

function notPublishable(problems: Problem[]): UnprocessableEntityException {
  return new UnprocessableEntityException({
    code: ERROR_CODES.ARTICLE_NOT_PUBLISHABLE,
    message: 'This tab cannot go on the web yet.',
    errors: problems,
  });
}

/** Another article has this slug on the web (or as its draft) in the same kind and language. */
async function slugOnWebElsewhere(
  tx: Prisma.TransactionClient,
  kind: ArticleKind,
  articleId: string,
  locale: string,
  slug: string,
): Promise<boolean> {
  const other = await tx.articleTranslation.findFirst({
    where: { kind, locale, NOT: { articleId }, OR: [{ slug }, { publishedSlug: slug }] },
    select: { id: true },
  });
  return other !== null;
}
