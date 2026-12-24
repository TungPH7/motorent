import type { Metadata } from 'next';

/** The meta tag name Naver Search Advisor looks for. */
const NAVER_VERIFICATION_META = 'naver-site-verification';

export interface SiteMetadataInput {
  /** The shop's name from A2 (or the page language's plain name): never hard-coded (§6.9). */
  shopName: string;
  siteUrl: string;
  indexing: boolean;
  iconUrl: string;
  /** The Naver Search Advisor site code from A2; null when the shop set none. */
  naverVerification: string | null;
}

/** Every page's title: "<page> · <shop>". */
export function titleTemplate(shopName: string): string {
  return `%s · ${shopName}`;
}

/** The defaults every page inherits; each page adds its own (page-metadata.ts). */
export function buildSiteMetadata({
  shopName,
  siteUrl,
  indexing,
  iconUrl,
  naverVerification,
}: SiteMetadataInput): Metadata {
  return {
    metadataBase: new URL(siteUrl),
    title: { default: shopName, template: titleTemplate(shopName) },
    applicationName: shopName,
    icons: { icon: [{ url: iconUrl, type: 'image/svg+xml' }] },
    // Kept on a temporary address too: the owner may verify before launch (pages stay noindex).
    ...(naverVerification
      ? { verification: { other: { [NAVER_VERIFICATION_META]: naverVerification } } }
      : {}),
    // Closed to search engines until launch (§6.10), whatever the page.
    ...(indexing ? {} : { robots: { index: false, follow: false } }),
  };
}
