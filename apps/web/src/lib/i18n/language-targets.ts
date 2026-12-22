import type { SitePage } from '@motorent/contracts/articles';
import type { PublicArticleEntry } from '@motorent/contracts/public-articles';
import { locales, type Locale } from '~/config/i18n';
import { PATH_PAGES, ROUTES } from '~/config/routes';
import { isPageEntry } from '~/lib/articles/page-entries';
import { guideLanguagePaths } from '~/lib/seo/guide-paths';
import type { LanguagePaths } from '~/lib/seo/urls';

/**
 * What the language picker needs to leave a page for another language: a guide's slug is different
 * in each language, a language may have no guides at all, and a site page is only where it is
 * published.
 */
export interface LanguageTargets {
  /** For each guide of the page's language, by its slug there: its path in each language. */
  guides: Record<string, LanguagePaths>;
  /** The languages that have at least one guide. */
  guideLocales: Locale[];
  /** For each site page, the languages it is published in. */
  pageLocales: Record<SitePage, Locale[]>;
}

export const NO_LANGUAGE_TARGETS: LanguageTargets = {
  guides: {},
  guideLocales: [],
  pageLocales: { ABOUT: [], CONTACT: [], FAQ: [], TERMS: [], PRIVACY: [] },
};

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
    pageLocales: {
      ABOUT: pageLocalesOf('ABOUT'),
      CONTACT: pageLocalesOf('CONTACT'),
      FAQ: pageLocalesOf('FAQ'),
      TERMS: pageLocalesOf('TERMS'),
      PRIVACY: pageLocalesOf('PRIVACY'),
    },
  };
}

/**
 * Where the same page is in `target` (a path without the language). Most pages are at the same
 * path in every language. A guide goes to the guide's own slug there, else to that language's guide
 * list if it has guides, else to its home page; the guide list follows the same rule. A site page
 * goes to its home page in a language it is not published in, except privacy, which every language
 * has (its built-in text).
 */
export function pathInLanguage(pathname: string, target: Locale, targets: LanguageTargets): string {
  const sitePage = PATH_PAGES.get(pathname);
  if (sitePage !== undefined) {
    return sitePage === 'PRIVACY' || targets.pageLocales[sitePage].includes(target)
      ? pathname
      : ROUTES.home;
  }
  const guidePrefix = `${ROUTES.guides}/`;
  const isList = pathname === ROUTES.guides;
  const isGuide = pathname.startsWith(guidePrefix);
  if (!isList && !isGuide) return pathname;
  const own = isGuide ? targets.guides[pathname.slice(guidePrefix.length)]?.[target] : undefined;
  if (own !== undefined) return own;
  return targets.guideLocales.includes(target) ? ROUTES.guides : ROUTES.home;
}
