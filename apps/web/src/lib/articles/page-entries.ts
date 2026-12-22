import type { SitePage } from '@motorent/contracts/articles';
import type { PublicArticleEntry } from '@motorent/contracts/public-articles';
import type { Locale } from '~/config/i18n';

/** True when the entry is the live tab of a site page in a language. */
export function isPageEntry(entry: PublicArticleEntry, page: SitePage, locale: Locale): boolean {
  return entry.kind === 'PAGE' && entry.page === page && entry.locale === locale;
}
