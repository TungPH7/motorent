import { BIKE_QUERY } from '~/config/routes';

/**
 * A page's address as measurement may have it: without the bike it is opened at, whose plate is the
 * shop's business. The ad's own parameters stay. An address without a bike comes back as it is.
 */
export function measuredAddress(href: string): string {
  const url = new URL(href);
  if (!url.searchParams.has(BIKE_QUERY)) return href;
  url.searchParams.delete(BIKE_QUERY);
  return url.href;
}
