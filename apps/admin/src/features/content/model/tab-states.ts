import type { Article, ArticleStatus } from '@motorent/contracts/articles';
import { ARTICLE_TAB_ORDER } from '@motorent/contracts/articles';
import type { SiteLocale } from '@motorent/contracts/locales';
import { EMPTY_TRANSLATION, sameValues, valuesOf, type TranslationValues } from './editor-values';

/** What the server last said about one tab; the typing is compared against `values`. */
export interface TabState {
  values: TranslationValues;
  /** The revision the typing started from; null for a tab nobody has saved. */
  revision: number | null;
  /** Null for a tab nobody has saved. */
  status: ArticleStatus | null;
  stale: boolean;
}

export type TabStates = Record<SiteLocale, TabState>;

function tabStateOf(article: Article | null, locale: SiteLocale): TabState {
  const translation = article?.translations.find((candidate) => candidate.locale === locale);
  return {
    values: valuesOf(translation),
    revision: translation?.revision ?? null,
    status: translation?.status ?? null,
    stale: translation?.stale ?? false,
  };
}

export function tabStatesOf(article: Article | null): TabStates {
  return {
    vi: tabStateOf(article, 'vi'),
    en: tabStateOf(article, 'en'),
    ko: tabStateOf(article, 'ko'),
    zh: tabStateOf(article, 'zh'),
    ja: tabStateOf(article, 'ja'),
    fr: tabStateOf(article, 'fr'),
  };
}

/**
 * The article as the server now has it. The tab just saved (or reloaded) starts over from it; the
 * other tabs keep what they were read at, so their typing is still checked against their own
 * revision, and only their state chip and label follow the server.
 */
export function mergeServerArticle(
  states: TabStates,
  article: Article,
  locale: SiteLocale,
): TabStates {
  const fresh = tabStatesOf(article);
  const merged = { ...states };
  for (const other of ARTICLE_TAB_ORDER) {
    merged[other] =
      other === locale
        ? fresh[other]
        : { ...states[other], status: fresh[other].status, stale: fresh[other].stale };
  }
  return merged;
}

/**
 * True when the typing in a tab is not saved. A tab nobody has saved only counts once something
 * besides its address is typed: the address is filled in for the user (from the English tab), and
 * looking at a tab must not make leaving the page ask a question.
 */
export function isTabDirty(state: TabState, current: TranslationValues): boolean {
  if (state.revision === null) {
    return !sameValues({ ...current, slug: EMPTY_TRANSLATION.slug }, EMPTY_TRANSLATION);
  }
  return !sameValues(current, state.values);
}
