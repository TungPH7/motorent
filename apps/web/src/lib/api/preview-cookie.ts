import { PREVIEW_TOKEN_TTL_MS } from '@motorent/contracts/articles';

/** The httpOnly cookie that keeps the signed preview token while draft mode is on. */
export const PREVIEW_COOKIE = 'motorent-preview';

/** The cookie lives as long as the token does; A1 cannot read the token's own expiry. */
export const PREVIEW_COOKIE_MAX_AGE_S = PREVIEW_TOKEN_TTL_MS / 1000;

/** Where /api/preview/exit goes when it is not given a path of the site. */
export const PREVIEW_EXIT_FALLBACK = '/en';
