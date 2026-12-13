import type { Metadata } from 'next';

export interface SiteMetadataInput {
  /** The shop's name from A2 (or the page language's plain name): never hard-coded (§6.9). */
  shopName: string;
  siteUrl: string;
  indexing: boolean;
  iconUrl: string;
}

/** The defaults every page inherits; plan 3 adds descriptions, canonical, hreflang and Open Graph. */
export function buildSiteMetadata({
  shopName,
  siteUrl,
  indexing,
  iconUrl,
}: SiteMetadataInput): Metadata {
  return {
    metadataBase: new URL(siteUrl),
    title: { default: shopName, template: `%s · ${shopName}` },
    applicationName: shopName,
    icons: { icon: [{ url: iconUrl, type: 'image/svg+xml' }] },
    // Closed to search engines until launch (§6.10), whatever the page.
    ...(indexing ? {} : { robots: { index: false, follow: false } }),
  };
}
