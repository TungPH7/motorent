import { SHOP_TIME_ZONE } from '@motorent/contracts/shop-time';

/** Language of the admin. The shop works in Vietnamese; other languages are a later decision. */
export const LOCALE = 'vi';

/** Every date and time in the admin is shown in the shop's time zone (Da Nang). */
export const TIME_ZONE = SHOP_TIME_ZONE;

/** localStorage key of the light/dark choice; public/theme-init.js reads the same key. */
export const COLOR_MODE_STORAGE_KEY = 'motorent-admin:mode';

/** localStorage key of the last holiday theme shown; public/theme-init.js paints it before React starts. */
export const ACTIVE_THEME_STORAGE_KEY = 'motorent-admin:theme';

/** A tab left open asks which holiday theme runs this often, so it follows the date past midnight. */
export const PUBLIC_SITE_REFETCH_INTERVAL_MS = 10 * 60 * 1000;

/** How long a toast stays on screen. */
export const TOAST_DURATION_MS = 4000;

/** A search waits this long after the last key before it asks the api. */
export const SEARCH_DEBOUNCE_MS = 300;

/** JPEG quality of a photo compressed on the phone: small enough for a weak network, still sharp. */
export const PHOTO_JPEG_QUALITY = 0.82;
/** What a transparent part turns into in a JPEG, which has no alpha; unpainted it would be black. */
export const PHOTO_JPEG_BACKGROUND = '#ffffff';
/** Quality of a WebP that keeps its transparency (island pictures). */
export const PHOTO_WEBP_QUALITY = PHOTO_JPEG_QUALITY;
/** The home hero fills a desktop screen, so it keeps more pixels than other photos. */
export const HERO_LONG_EDGE_PX = 2400;

/** Waits before sending a photo again after the network or the api failed; the last one repeats. */
export const PHOTO_RETRY_DELAYS_MS = [5_000, 15_000, 60_000, 300_000] as const;
/** An upload with no answer by then counts as a dropped network: the queue tries again. */
export const PHOTO_UPLOAD_TIMEOUT_MS = 60_000;

/**
 * The article editor tells the form about typing this long after the last key (and at once when it
 * loses focus or closes). Turning the text into the api's JSON and checking it costs 4-12 ms on a
 * desktop for a body of the largest size, several times that on a phone: not on every key.
 */
export const BODY_EMIT_DEBOUNCE_MS = 200;
