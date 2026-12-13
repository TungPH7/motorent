import type { PublicSite } from '@motorent/contracts/public-site';

/** The name the site shows: the short name, else the full one; empty until the owner sets one. */
export function shopDisplayName(site: Pick<PublicSite, 'shortName' | 'shopName'>): string {
  return site.shortName || site.shopName;
}
