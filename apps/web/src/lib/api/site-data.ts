import 'server-only';
import {
  publicBikeModelListSchema,
  publicSiteSchema,
  type PublicBikeModel,
  type PublicSite,
} from '@motorent/contracts/public-site';
import { unstable_cache } from 'next/cache';
import { LastGoodReader } from './last-good-reader';
import { fetchPublic } from './public-api';

/**
 * Seconds a cached answer is served before it is read again in the background: with the api's
 * own 15 s, a change saved in A2 is on the site within a minute (§6.4). It also keeps the site's
 * server well under the api's rate limit.
 */
export const REFRESH_SECONDS = 45;
/** After a failed read the api is left alone this long. */
export const RETRY_AFTER_MS = 30_000;

/** What the site shows before the api has ever answered: no name, no chat buttons, no bikes. */
export const SAFE_SITE: PublicSite = {
  shopName: '',
  shortName: '',
  phone: '',
  address: '',
  email: '',
  openingHours: null,
  delivery: { freeDistanceMeters: 0, feePerKmVnd: 0 },
  chatChannels: [],
  wechatQrUrl: null,
  rates: null,
};

const siteReader = new LastGoodReader<PublicSite>({
  label: 'public site',
  fallback: SAFE_SITE,
  retryAfterMs: RETRY_AFTER_MS,
  read: unstable_cache(() => fetchPublic('/site', publicSiteSchema), ['public-site'], {
    revalidate: REFRESH_SECONDS,
    tags: ['site'],
  }),
});

const bikeModelsReader = new LastGoodReader<PublicBikeModel[]>({
  label: 'public bike models',
  fallback: [],
  retryAfterMs: RETRY_AFTER_MS,
  read: unstable_cache(
    async () => (await fetchPublic('/bike-models', publicBikeModelListSchema)).data,
    ['public-bike-models'],
    { revalidate: REFRESH_SECONDS, tags: ['bike-models'] },
  ),
});

/** The shop as the site shows it: the api's latest, or the last good, or SAFE_SITE. */
export function getSite(): Promise<PublicSite> {
  return siteReader.get();
}

/** The bike models with today's status: the api's latest, or the last good, or none. */
export function getBikeModels(): Promise<PublicBikeModel[]> {
  return bikeModelsReader.get();
}
