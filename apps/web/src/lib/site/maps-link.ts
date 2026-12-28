import type { GeoPoint } from '@motorent/contracts/geo';
import { localeSettings, type Locale } from '~/config/i18n';
import { GOOGLE_MAPS_ORIGIN } from '~/config/map';

const MAPS_SEARCH_URL = `${GOOGLE_MAPS_ORIGIN}/maps/search/?api=1&query=`;

/** A link that opens Google Maps on a search for the address. */
export function mapsSearchUrl(address: string): string {
  return `${MAPS_SEARCH_URL}${encodeURIComponent(address)}`;
}

/** A link that opens Google Maps on a point. */
export function mapsPointUrl(point: GeoPoint): string {
  return `${MAPS_SEARCH_URL}${point.lat},${point.lng}`;
}

/**
 * Google's map of a point, for a frame. It needs no key, so the shop has no account to keep. The
 * language is the page's own tag: by region (zh-CN), Google sends the edition it makes for China.
 */
export function mapsEmbedUrl(point: GeoPoint, zoom: number, locale: Locale): string {
  const language = localeSettings[locale].languageTag;
  return `${GOOGLE_MAPS_ORIGIN}/maps?q=${point.lat},${point.lng}&z=${zoom}&hl=${language}&output=embed`;
}
