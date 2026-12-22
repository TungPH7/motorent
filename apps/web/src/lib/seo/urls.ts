import { defaultLocale, localeSettings, locales, type Locale } from '~/config/i18n';

/** A page's absolute address in one language: "/" is the language's home ("/en", not "/en/"). */
export function localizedUrl(siteUrl: string, locale: Locale, path: string): string {
  return `${siteUrl}/${locale}${path === '/' ? '' : path}`;
}

/** The path of a page in each language it exists in (a page whose slug differs by language). */
export type LanguagePaths = Partial<Record<Locale, string>>;

/**
 * The page in each language it exists in, keyed by hreflang (zh-Hans for zh), and x-default (§6.6.2):
 * one list for the head's alternates and the sitemap's. A single path is the page in every language
 * with x-default on English; per-language paths list only those languages, x-default on English if
 * it is there, else on the first language in the site's order.
 */
export function languageAlternates(
  siteUrl: string,
  paths: string | LanguagePaths,
): Record<string, string> {
  const byLocale: LanguagePaths =
    typeof paths === 'string'
      ? Object.fromEntries(locales.map((locale) => [locale, paths]))
      : paths;
  const present = locales.filter((locale) => byLocale[locale] !== undefined);
  const languages: Record<string, string> = {};
  for (const locale of present) {
    languages[localeSettings[locale].languageTag] = localizedUrl(
      siteUrl,
      locale,
      byLocale[locale] ?? '/',
    );
  }
  const fallback = present.includes(defaultLocale) ? defaultLocale : present[0];
  if (fallback !== undefined) {
    languages['x-default'] = localizedUrl(siteUrl, fallback, byLocale[fallback] ?? '/');
  }
  return languages;
}

/**
 * The social image an opengraph-image file draws for a page: "/" is the language's card
 * (app/[locale]/opengraph-image.tsx), a model's path its own.
 */
export function ogImageUrl(siteUrl: string, locale: Locale, path = '/'): string {
  return `${localizedUrl(siteUrl, locale, path)}/opengraph-image`;
}
