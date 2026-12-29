import { Body, Controller, Get, HttpCode, Param, Post, Put, Query } from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  articleKindSchema,
  articleLocaleSchema,
  createArticleRequestSchema,
  guideDetailsSchema,
  publishRequestSchema,
  restoreRequestSchema,
  saveTranslationRequestSchema,
  type Article,
  type ArticleKind,
  type ArticleListItem,
  type ArticleTargets,
  type ArticleVersion,
  type CreateArticleRequest,
  type GuideDetails,
  type PreviewResponse,
  type PublishRequest,
  type RestoreRequest,
  type SaveTranslationRequest,
} from '@motorent/contracts/articles';
import type { SiteLocale } from '@motorent/contracts/locales';
import type { ShopValueChoice } from '@motorent/contracts/shop-values';
import { z } from 'zod';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { MaxDepthPipe } from '../../common/pipes/max-depth.pipe';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { AuthUser } from '../auth/types/jwt-payload';
import { Action } from '../authz/casl-ability.factory';
import { CheckPolicies } from '../authz/check-policies.decorator';
import { ARTICLE_REQUEST_MAX_DEPTH } from './articles.rules';
import { ArticlePublishingService } from './article-publishing.service';
import { ArticlesService } from './articles.service';
import { ShopValuesService } from './shop-values.service';

const versionNumberSchema = z.coerce.number().int().min(1);
const listQuerySchema = z.object({ kind: articleKindSchema.optional() });

/** Article drafts, tab by tab (ADM-CMS01, ADM-CMS02). */
@ApiTags('Articles')
@ApiCookieAuth()
@Controller({ path: 'articles', version: '1' })
export class ArticlesController {
  constructor(
    private readonly articles: ArticlesService,
    private readonly publishing: ArticlePublishingService,
    private readonly shopValues: ShopValuesService,
  ) {}

  @Post()
  @CheckPolicies((ability) => ability.can(Action.Create, 'Article'))
  @ApiOperation({ summary: 'Start an article with its first tab.' })
  create(
    @CurrentUser() actor: AuthUser,
    @Body(
      new MaxDepthPipe(ARTICLE_REQUEST_MAX_DEPTH, 'draft.body'),
      new ZodValidationPipe(createArticleRequestSchema),
    )
    body: CreateArticleRequest,
  ): Promise<Article> {
    return this.articles.create(actor.userId, body);
  }

  @Get()
  @CheckPolicies((ability) => ability.can(Action.Read, 'Article'))
  @ApiOperation({ summary: 'The articles, the most recently edited first.' })
  async list(
    @Query(new ZodValidationPipe(listQuerySchema)) query: { kind?: ArticleKind },
  ): Promise<{ data: ArticleListItem[] }> {
    return { data: await this.articles.list(query.kind) };
  }

  // `targets` and `shop-values` are declared before `:id` so a word is not read as an article id.
  @Get('shop-values')
  @CheckPolicies((ability) => ability.can(Action.Read, 'Article'))
  @ApiOperation({ summary: 'The numbers from A2 an article can show.' })
  async listShopValues(): Promise<{ data: ShopValueChoice[] }> {
    return { data: await this.shopValues.list() };
  }

  @Get('targets')
  @CheckPolicies((ability) => ability.can(Action.Read, 'Article'))
  @ApiOperation({ summary: 'The pages and bike models an article can be written for.' })
  targets(): Promise<ArticleTargets> {
    return this.articles.targets();
  }

  @Get(':id')
  @CheckPolicies((ability) => ability.can(Action.Read, 'Article'))
  @ApiOperation({ summary: 'One article with all its tabs.' })
  get(@Param('id') id: string): Promise<Article> {
    return this.articles.get(id);
  }

  @Put(':id/translations/:locale')
  @CheckPolicies((ability) => ability.can(Action.Update, 'Article'))
  @ApiOperation({ summary: 'Save the draft of one tab.' })
  save(
    @CurrentUser() actor: AuthUser,
    @Param('id') id: string,
    @Param('locale', new ZodValidationPipe(articleLocaleSchema)) locale: SiteLocale,
    @Body(
      new MaxDepthPipe(ARTICLE_REQUEST_MAX_DEPTH, 'body'),
      new ZodValidationPipe(saveTranslationRequestSchema),
    )
    body: SaveTranslationRequest,
  ): Promise<Article> {
    return this.articles.saveDraft(actor.userId, id, locale, body);
  }

  @Put(':id/guide')
  @CheckPolicies((ability) => ability.can(Action.Update, 'ArticlePublication'))
  @ApiOperation({ summary: 'Set the topic and author of a guide; the web shows them at once.' })
  setGuide(
    @CurrentUser() actor: AuthUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(guideDetailsSchema)) body: GuideDetails,
  ): Promise<Article> {
    return this.articles.setGuide(actor.userId, id, body);
  }

  @Post(':id/translations/:locale/dismiss-stale')
  @HttpCode(200)
  @CheckPolicies((ability) => ability.can(Action.Update, 'ArticlePublication'))
  @ApiOperation({ summary: 'Switch off the "Vietnamese text changed" label of a tab.' })
  dismissStale(
    @CurrentUser() actor: AuthUser,
    @Param('id') id: string,
    @Param('locale', new ZodValidationPipe(articleLocaleSchema)) locale: SiteLocale,
  ): Promise<Article> {
    return this.articles.dismissStale(actor.userId, id, locale);
  }

  @Post(':id/translations/:locale/publish')
  @HttpCode(200)
  @CheckPolicies((ability) => ability.can(Action.Create, 'ArticlePublication'))
  @ApiOperation({ summary: 'Put the draft of one tab on the web as the next version.' })
  publish(
    @CurrentUser() actor: AuthUser,
    @Param('id') id: string,
    @Param('locale', new ZodValidationPipe(articleLocaleSchema)) locale: SiteLocale,
    @Body(new ZodValidationPipe(publishRequestSchema)) body: PublishRequest,
  ): Promise<Article> {
    return this.publishing.publish(actor.userId, id, locale, body.revision);
  }

  @Post(':id/translations/:locale/unpublish')
  @HttpCode(200)
  @CheckPolicies((ability) => ability.can(Action.Delete, 'ArticlePublication'))
  @ApiOperation({ summary: 'Take one tab off the web, keeping its draft and versions.' })
  unpublish(
    @CurrentUser() actor: AuthUser,
    @Param('id') id: string,
    @Param('locale', new ZodValidationPipe(articleLocaleSchema)) locale: SiteLocale,
  ): Promise<Article> {
    return this.publishing.unpublish(actor.userId, id, locale);
  }

  @Get(':id/translations/:locale/versions')
  @CheckPolicies((ability) => ability.can(Action.Read, 'Article'))
  @ApiOperation({ summary: 'The versions of one tab, newest first.' })
  async versions(
    @Param('id') id: string,
    @Param('locale', new ZodValidationPipe(articleLocaleSchema)) locale: SiteLocale,
  ): Promise<{ data: ArticleVersion[] }> {
    return { data: await this.publishing.versions(id, locale) };
  }

  @Post(':id/translations/:locale/versions/:number/restore')
  @HttpCode(200)
  @CheckPolicies((ability) => ability.can(Action.Update, 'ArticlePublication'))
  @ApiOperation({ summary: 'Copy a version into the draft of its tab.' })
  restore(
    @CurrentUser() actor: AuthUser,
    @Param('id') id: string,
    @Param('locale', new ZodValidationPipe(articleLocaleSchema)) locale: SiteLocale,
    @Param('number', new ZodValidationPipe(versionNumberSchema)) number: number,
    @Body(new ZodValidationPipe(restoreRequestSchema)) body: RestoreRequest,
  ): Promise<Article> {
    return this.publishing.restore(actor.userId, id, locale, number, body.baseRevision);
  }

  @Post(':id/translations/:locale/preview')
  @HttpCode(200)
  @CheckPolicies((ability) => ability.can(Action.Read, 'Article'))
  @ApiOperation({ summary: 'A signed link that opens the draft of one tab on the site.' })
  preview(
    @Param('id') id: string,
    @Param('locale', new ZodValidationPipe(articleLocaleSchema)) locale: SiteLocale,
  ): Promise<PreviewResponse> {
    return this.publishing.preview(id, locale);
  }
}
