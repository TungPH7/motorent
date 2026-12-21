import { Controller, Get, Header, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { articleKindSchema, type ArticleKind } from '@motorent/contracts/articles';
import type { PublicArticle, PublicArticleEntry } from '@motorent/contracts/public-articles';
import { z } from 'zod';
import { Public } from '../../common/decorators/public.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import {
  PUBLIC_CACHE_CONTROL,
  PUBLIC_SITE_LIMIT,
  ONE_MINUTE_MS,
} from '../public-site/public-site.controller';
import { PublicArticlesService } from './public-articles.service';

const listQuerySchema = z.object({ kind: articleKindSchema.optional() });

/** The articles on the web, and the draft behind a signed preview address. No sign-in. */
@ApiTags('Public site')
@Public()
@Throttle({ default: { limit: PUBLIC_SITE_LIMIT, ttl: ONE_MINUTE_MS } })
@Controller({ path: 'public', version: '1' })
export class PublicArticlesController {
  constructor(private readonly articles: PublicArticlesService) {}

  @Get('articles')
  @Header('Cache-Control', PUBLIC_CACHE_CONTROL)
  @ApiOperation({ summary: 'Every article tab on the web, with its slug and its other languages.' })
  list(
    @Query(new ZodValidationPipe(listQuerySchema)) query: { kind?: ArticleKind },
  ): Promise<{ data: PublicArticleEntry[] }> {
    return this.articles.list(query.kind);
  }

  @Get('articles/:id/:locale')
  @Header('Cache-Control', PUBLIC_CACHE_CONTROL)
  @ApiOperation({ summary: 'One article tab as it is on the web; 404 when it is not.' })
  get(@Param('id') id: string, @Param('locale') locale: string): Promise<PublicArticle> {
    return this.articles.get(id, locale);
  }

  @Get('article-previews/:token')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'The draft behind a signed preview token; 404 when it is no good.' })
  preview(@Param('token') token: string): Promise<PublicArticle> {
    return this.articles.preview(token);
  }
}
