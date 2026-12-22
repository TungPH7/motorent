import type { PublicArticleEntry } from '@motorent/contracts/public-articles';
import { locales, type Locale } from '~/config/i18n';
import { ROUTES } from '~/config/routes';
import { guideLanguagePaths } from '~/lib/seo/guide-paths';
import type { LanguagePaths } from '~/lib/seo/urls';

/**
 * What the language picker needs to leave a guide page for another language: a guide's slug is
 * different in each language, and a language may have no guides at all.
 */
export interface LanguageTargets {
  /** For each guide of the page's language, by its slug there: its path in each language. */
  guides: Record<string, LanguagePaths>;
  /** The languages that have at least one guide. */
  guideLocales: Locale[];
}

export const NO_LANGUAGE_TARGETS: LanguageTargets = { guides: {}, guideLocales: [] };

/** The targets for a page in `locale`, from the guides the api lists. */
export function languageTargets(
  entries: readonly PublicArticleEntry[],
  locale: Locale,
): LanguageTargets {
  return {
    guides: Object.fromEntries(
      entries
        .filter((entry) => entry.locale === locale)
        .map((e) => [e.slug, guideLanguagePaths(e)]),
    ),
    guideLocales: locales.filter((other) => entries.some((entry) => entry.locale === other)),
  };
}

/**
 * Where the same page is in `target` (a path without the language). Every page is at the same path
 * but a guide: it goes to the guide's own slug there, else to that language's guide list if it
 * has guides, else to its home page. The guide list follows the same rule.
 */
export function pathInLanguage(pathname: string, target: Locale, targets: LanguageTargets): string {
  const guidePrefix = `${ROUTES.guides}/`;
  const isList = pathname === ROUTES.guides;
  const isGuide = pathname.startsWith(guidePrefix);
  if (!isList && !isGuide) return pathname;
  const own = isGuide ? targets.guides[pathname.slice(guidePrefix.length)]?.[target] : undefined;
  if (own !== undefined) return own;
  return targets.guideLocales.includes(target) ? ROUTES.guides : ROUTES.home;
}
