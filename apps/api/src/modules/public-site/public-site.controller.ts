import { Controller, Get, Header, Param } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type {
  PublicBikeModel,
  PublicBikeModelList,
  PublicSite,
} from '@motorent/contracts/public-site';
import { Public } from '../../common/decorators/public.decorator';
import { PublicSiteService } from './public-site.service';

/** Calls per minute from one address: the site's server reads these, not each visitor's browser. */
export const PUBLIC_SITE_LIMIT = 120;
const ONE_MINUTE_MS = 60_000;
/**
 * Seconds a cache may keep an answer. With the site reading again every minute, a change in A2 is
 * on the web within about a minute and a half (spec §6.4: about a minute).
 */
const PUBLIC_CACHE_CONTROL = 'public, max-age=30';

/** What the public site (A1) shows: the shop and its bike models with today's status. No sign-in. */
@ApiTags('Public site')
@Public()
@Throttle({ default: { limit: PUBLIC_SITE_LIMIT, ttl: ONE_MINUTE_MS } })
@Controller({ path: 'public', version: '1' })
export class PublicSiteController {
  constructor(private readonly publicSite: PublicSiteService) {}

  @Get('site')
  @Header('Cache-Control', PUBLIC_CACHE_CONTROL)
  @ApiOperation({ summary: 'The shop: contact, hours, delivery rule, chat apps switched on.' })
  site(): Promise<PublicSite> {
    return this.publicSite.site();
  }

  @Get('bike-models')
  @Header('Cache-Control', PUBLIC_CACHE_CONTROL)
  @ApiOperation({ summary: 'Bike models in use, with prices, photos and today’s status.' })
  bikeModels(): Promise<PublicBikeModelList> {
    return this.publicSite.bikeModels();
  }

  @Get('bike-models/:slug')
  @Header('Cache-Control', PUBLIC_CACHE_CONTROL)
  @ApiOperation({ summary: 'One bike model by its slug.' })
  bikeModel(@Param('slug') slug: string): Promise<PublicBikeModel> {
    return this.publicSite.bikeModel(slug);
  }
}
