import 'server-only';
import { DEFAULT_SECOND_APP } from '@motorent/contracts/chat';
import {
  publicBikeModelListSchema,
  publicSiteSchema,
  type PublicBikeModel,
  type PublicSite,
} from '@motorent/contracts/public-site';
import { LastGoodReader } from './last-good-reader';
import { fetchPublic } from './public-api';

/**
 * How long an answer is served from memory. Older, the page reads the api again first, so a change
 * saved in A2 is on the site within a minute (§6.4) however few visitors there are; it also keeps
 * the site's server well under the api's rate limit.
 */
export const FRESH_FOR_MS = 45_000;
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
  mapPoint: null,
  delivery: { freeDistanceMeters: 0, feePerKmVnd: 0 },
  chatChannels: [],
  secondApps: DEFAULT_SECOND_APP,
  googleRating: null,
  googleReviewUrl: '',
  wechatQrUrl: null,
  homeHero: { wide: null, tall: null },
  rates: null,
  activeTheme: null,
  measurement: null,
  naverVerification: null,
};

const siteReader = new LastGoodReader<PublicSite>({
  label: 'public site',
  fallback: SAFE_SITE,
  freshForMs: FRESH_FOR_MS,
  retryAfterMs: RETRY_AFTER_MS,
  read: () => fetchPublic('/site', publicSiteSchema),
});

const bikeModelsReader = new LastGoodReader<PublicBikeModel[]>({
  label: 'public bike models',
  fallback: [],
  freshForMs: FRESH_FOR_MS,
  retryAfterMs: RETRY_AFTER_MS,
  read: async () => (await fetchPublic('/bike-models', publicBikeModelListSchema)).data,
});

/** The shop as the site shows it: the api's latest, or the last good, or SAFE_SITE. */
export function getSite(): Promise<PublicSite> {
  return siteReader.get();
}

/** The bike models with today's status: the api's latest, or the last good, or none. */
export function getBikeModels(): Promise<PublicBikeModel[]> {
  return bikeModelsReader.get();
}
