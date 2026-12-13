import { defaultLocale, localeSettings, locales, type Locale } from '~/config/i18n';

/** A page's absolute address in one language: "/" is the language's home ("/en", not "/en/"). */
export function localizedUrl(siteUrl: string, locale: Locale, path: string): string {
  return `${siteUrl}/${locale}${path === '/' ? '' : path}`;
}

/**
 * The page in every language, keyed by hreflang (zh-Hans for zh), and x-default on the English
 * one (§6.6.2): one list for the head's alternates and the sitemap's.
 */
export function languageAlternates(siteUrl: string, path: string): Record<string, string> {
  const languages: Record<string, string> = {};
  for (const locale of locales) {
    languages[localeSettings[locale].languageTag] = localizedUrl(siteUrl, locale, path);
  }
  languages['x-default'] = localizedUrl(siteUrl, defaultLocale, path);
  return languages;
}

/**
 * The social image an opengraph-image file draws for a page: "/" is the language's card
 * (app/[locale]/opengraph-image.tsx), a model's path its own.
 */
export function ogImageUrl(siteUrl: string, locale: Locale, path = '/'): string {
  return `${localizedUrl(siteUrl, locale, path)}/opengraph-image`;
}
