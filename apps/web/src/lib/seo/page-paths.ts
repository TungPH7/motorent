import type { SitePage } from '@motorent/contracts/articles';
import type { PublicArticleEntry } from '@motorent/contracts/public-articles';
import { locales } from '~/config/i18n';
import { PAGE_PATHS } from '~/config/routes';
import type { LanguagePaths } from './urls';

/** A site page's path in each language it is published in. */
export function pageLanguagePaths(
  entries: readonly PublicArticleEntry[],
  page: SitePage,
): LanguagePaths {
  return Object.fromEntries(
    locales
      .filter((locale) =>
        entries.some(
          (entry) => entry.kind === 'PAGE' && entry.page === page && entry.locale === locale,
        ),
      )
      .map((locale) => [locale, PAGE_PATHS[page]]),
  );
}
