import { Controller, Get, Header, Param } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type {
  PublicBikeModel,
  PublicBikeModelList,
  PublicSite,
} from '@motorent/contracts/public-site';
import { Public } from '../../common/decorators/public.decorator';
import { ONE_MINUTE_MS, PUBLIC_CACHE_CONTROL, PUBLIC_SITE_LIMIT } from '../../common/public-site';
import { PublicSiteService } from './public-site.service';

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
