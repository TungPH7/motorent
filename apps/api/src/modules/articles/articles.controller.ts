import { Body, Controller, Get, HttpCode, Param, Post, Put, Query } from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  articleKindSchema,
  articleLocaleSchema,
  createArticleRequestSchema,
  saveTranslationRequestSchema,
  type Article,
  type ArticleKind,
  type ArticleListItem,
  type CreateArticleRequest,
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
import { ArticlesService } from './articles.service';
import { ShopValuesService } from './shop-values.service';

const listQuerySchema = z.object({ kind: articleKindSchema.optional() });

/** Article drafts, tab by tab (ADM-CMS01, ADM-CMS02). */
@ApiTags('Articles')
@ApiCookieAuth()
@Controller({ path: 'articles', version: '1' })
export class ArticlesController {
  constructor(
    private readonly articles: ArticlesService,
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

  // Declared before `:id` so the word is not read as an article id.
  @Get('shop-values')
  @CheckPolicies((ability) => ability.can(Action.Read, 'Article'))
  @ApiOperation({ summary: 'The numbers from A2 an article can show.' })
  async listShopValues(): Promise<{ data: ShopValueChoice[] }> {
    return { data: await this.shopValues.list() };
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
}
