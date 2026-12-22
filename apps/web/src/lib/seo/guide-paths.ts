import type { PublicArticleEntry } from '@motorent/contracts/public-articles';
import { locales } from '~/config/i18n';
import { ROUTES } from '~/config/routes';
import type { LanguagePaths } from './urls';

/** The guide list's path in each language that has a guide. */
export function guideListLanguagePaths(entries: readonly PublicArticleEntry[]): LanguagePaths {
  return Object.fromEntries(
    locales
      .filter((locale) => entries.some((entry) => entry.locale === locale))
      .map((locale) => [locale, ROUTES.guides]),
  );
}

/** A guide's path in each language it is published in, its own slug in each. */
export function guideLanguagePaths(entry: PublicArticleEntry): LanguagePaths {
  const paths: LanguagePaths = {};
  for (const locale of locales) {
    const slug = locale === entry.locale ? entry.slug : entry.alternates[locale];
    if (slug !== undefined) paths[locale] = ROUTES.guide(slug);
  }
  return paths;
}
