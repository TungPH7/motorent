const MAPS_SEARCH_URL = 'https://www.google.com/maps/search/?api=1&query=';

/** A link that opens Google Maps on a search for the address. */
export function mapsSearchUrl(address: string): string {
  return `${MAPS_SEARCH_URL}${encodeURIComponent(address)}`;
}
