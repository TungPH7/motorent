import type { SitePage } from '@motorent/contracts/articles';
import type { PublicArticleEntry } from '@motorent/contracts/public-articles';
import { locales, type Locale } from '~/config/i18n';
import { isPageEntry } from '~/lib/articles/page-entries';
import { guideLanguagePaths, guideLists } from '~/lib/seo/guide-paths';
import type { LanguageTargets } from './path-in-language';

/** The targets for a page in `locale`, from the articles (of every kind) the api lists. */
export function languageTargets(
  entries: readonly PublicArticleEntry[],
  locale: Locale,
): LanguageTargets {
  const guides = entries.filter((entry) => entry.kind === 'GUIDE');
  const pageLocalesOf = (page: SitePage) =>
    locales.filter((other) => entries.some((entry) => isPageEntry(entry, page, other)));
  return {
    guides: Object.fromEntries(
      guides.filter((entry) => entry.locale === locale).map((e) => [e.slug, guideLanguagePaths(e)]),
    ),
    guideLocales: locales.filter((other) => guides.some((entry) => entry.locale === other)),
    guideLists: Object.fromEntries(guideLists(guides).map((list) => [list.path, list.locales])),
    pageLocales: {
      ABOUT: pageLocalesOf('ABOUT'),
      CONTACT: pageLocalesOf('CONTACT'),
      FAQ: pageLocalesOf('FAQ'),
      TERMS: pageLocalesOf('TERMS'),
      PRIVACY: pageLocalesOf('PRIVACY'),
    },
  };
}
