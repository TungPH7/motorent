/** Calls per minute from one address: the site's server reads these, not each visitor's browser. */
export const PUBLIC_SITE_LIMIT = 120;
export const ONE_MINUTE_MS = 60_000;
/**
 * Seconds a cache may keep an answer. The site reads again at most every 45 seconds (Phase 1b
 * plan 2), so a change saved in A2 is on the web within a minute (spec §6.4).
 */
export const PUBLIC_CACHE_CONTROL = 'public, max-age=15';
