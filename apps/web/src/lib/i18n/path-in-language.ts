import type { SitePage } from '@motorent/contracts/articles';
import type { Locale } from '~/config/i18n';
import { PATH_PAGES, ROUTES } from '~/config/routes';
import type { LanguagePaths } from '~/lib/seo/urls';

/**
 * What the language picker needs to leave a page for another language: a guide's slug is different
 * in each language, a language may have no guides at all or fewer pages of them, and a site page is
 * only where it is published.
 */
export interface LanguageTargets {
  /** For each guide of the page's language, by its slug there: its path in each language. */
  guides: Record<string, LanguagePaths>;
  /** The languages that have at least one guide. */
  guideLocales: Locale[];
  /** For each page that lists guides, by its path: the languages that have that very page. */
  guideLists: Record<string, Locale[]>;
  /** For each site page, the languages it is published in. */
  pageLocales: Record<SitePage, Locale[]>;
}

export const NO_LANGUAGE_TARGETS: LanguageTargets = {
  guides: {},
  guideLocales: [],
  guideLists: {},
  pageLocales: { ABOUT: [], CONTACT: [], FAQ: [], TERMS: [], PRIVACY: [] },
};

/**
 * Where the same page is in `target` (a path without the language). Most pages are at the same
 * path in every language. A guide goes to the guide's own slug there, a page of a guide list or of
 * a topic to the same page there; a language without it gets its guide list if it has guides, else
 * its home page. A site page goes to its home page in a language it is not published in, except
 * privacy, which every language has (its built-in text).
 */
export function pathInLanguage(pathname: string, target: Locale, targets: LanguageTargets): string {
  const sitePage = PATH_PAGES.get(pathname);
  if (sitePage !== undefined) {
    return sitePage === 'PRIVACY' || targets.pageLocales[sitePage].includes(target)
      ? pathname
      : ROUTES.home;
  }
  const guidePrefix = `${ROUTES.guides}/`;
  if (pathname !== ROUTES.guides && !pathname.startsWith(guidePrefix)) return pathname;
  if (targets.guideLists[pathname]?.includes(target)) return pathname;
  const own = targets.guides[pathname.slice(guidePrefix.length)]?.[target];
  if (own !== undefined) return own;
  return targets.guideLocales.includes(target) ? ROUTES.guides : ROUTES.home;
}
