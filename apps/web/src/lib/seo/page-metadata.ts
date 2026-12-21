import type { Metadata } from 'next';
import { localeSettings, locales, type Locale } from '~/config/i18n';
import { OG_IMAGE_SIZE } from './og-style';
import { titleTemplate } from './site-metadata';
import { languageAlternates, localizedUrl, ogImageUrl, type LanguagePaths } from './urls';

export interface PageMetadataInput {
  locale: Locale;
  /** The page's path without the language: "/", "/bikes", "/bikes/honda-lead". */
  path: string;
  title: string;
  description: string;
  siteUrl: string;
  /** The shop's name, for og:site_name. */
  siteName: string;
  /**
   * The page's path in each language it is published in, when that is not all six (a guide with
   * a slug of its own per language): hreflang and og:locale list only those.
   */
  languagePaths?: LanguagePaths;
  /** The path whose opengraph-image draws this page's card; the language's card by default. */
  imagePath?: string;
}

/**
 * A page's own metadata (§6.6.6): title and description in its language, the canonical on itself,
 * hreflang for the six languages, Open Graph and a large Twitter card (Twitter takes the Open Graph
 * image). The image is named here: Next only adds an opengraph-image file's image to a page that sets
 * no openGraph of its own, unless the file sits in the page's own folder.
 */
export function pageMetadata({
  locale,
  path,
  title,
  description,
  siteUrl,
  siteName,
  languagePaths,
  imagePath = '/',
}: PageMetadataInput): Metadata {
  const url = localizedUrl(siteUrl, locale, path);
  return {
    // The layout's title template applies to the pages below it, not to the home page beside it.
    title: path === '/' ? { absolute: titleTemplate(siteName).replace('%s', title) } : title,
    description,
    alternates: { canonical: url, languages: languageAlternates(siteUrl, languagePaths ?? path) },
    openGraph: {
      type: 'website',
      url,
      title,
      description,
      siteName,
      locale: localeSettings[locale].ogLocale,
      alternateLocale: locales
        .filter(
          (other) => other !== locale && (!languagePaths || languagePaths[other] !== undefined),
        )
        .map((other) => localeSettings[other].ogLocale),
      images: [
        { url: ogImageUrl(siteUrl, locale, imagePath), ...OG_IMAGE_SIZE, type: 'image/png' },
      ],
    },
    twitter: { card: 'summary_large_image' },
  };
}
