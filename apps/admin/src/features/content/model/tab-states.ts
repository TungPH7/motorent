import type { Article, ArticleStatus, ArticleTranslation } from '@motorent/contracts/articles';
import { ARTICLE_TAB_ORDER } from '@motorent/contracts/articles';
import type { SiteLocale } from '@motorent/contracts/locales';
import { EMPTY_TRANSLATION, sameValues, valuesOf, type TranslationValues } from './editor-values';

/** What the server last said about one tab; the typing is compared against `values`. */
export interface TabState {
  values: TranslationValues;
  /** The revision the typing started from; null for a tab nobody has saved. */
  revision: number | null;
  /**
   * The article's `viRevision` when this tab was loaded. Only the Vietnamese tab's value is read
   * (see `heldViRevision`): it is the Vietnamese text this editor holds, so it moves only when that
   * tab is loaded, saved, reloaded or restored. The other tabs just keep their initial value.
   */
  seenViRevision: number;
  /** The `revision` the stored back translation was written for; null when there is none. */
  backTranslationRevision: number | null;
  /** Null for a tab nobody has saved. */
  status: ArticleStatus | null;
  stale: boolean;
  /** What the web shows now; null when this tab is not on the web. */
  live: ArticleTranslation['live'];
  /** The stored body no longer parses, so the tab opened with an empty one. */
  bodyUnreadable: boolean;
}

export type TabStates = Record<SiteLocale, TabState>;

function tabStateOf(article: Article | null, locale: SiteLocale): TabState {
  const translation = article?.translations.find((candidate) => candidate.locale === locale);
  return {
    values: valuesOf(translation),
    revision: translation?.revision ?? null,
    seenViRevision: article?.viRevision ?? 0,
    backTranslationRevision: translation?.backTranslationRevision ?? null,
    status: translation?.status ?? null,
    stale: translation?.stale ?? false,
    live: translation?.live ?? null,
    bodyUnreadable: translation?.body === null,
  };
}

/**
 * The `viRevision` of the Vietnamese text this editor holds: what a save of another language
 * sends, so the label only goes for Vietnamese text the writer had in front of them. A save, reload,
 * restore, publish, take-down or dismissal of another tab never raises it.
 */
export function heldViRevision(states: TabStates): number {
  return states.vi.seenViRevision;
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
 * The article as the server now has it. The tab just saved (or reloaded) starts over from it. The
 * other tabs keep what they were read at, so their typing is still checked against their own
 * revision, and only their state chip and label follow the server. The Vietnamese revision held
 * (see `heldViRevision`) is renewed only when the tab saved, reloaded or restored is the
 * Vietnamese one.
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
        ? {
            ...fresh[other],
            // Only the Vietnamese tab's own save, reload or restore renews the Vietnamese revision.
            seenViRevision:
              locale === 'vi' ? fresh[other].seenViRevision : states[other].seenViRevision,
          }
        : {
            ...states[other],
            status: fresh[other].status,
            stale: fresh[other].stale,
            live: fresh[other].live,
          };
  }
  return merged;
}

/**
 * The article after a publish, take-down or dismissal. Only the chips, labels and live state follow
 * the server: every tab keeps its own values and revision, so typing is still checked against the
 * revision it started from.
 */
export function mergeServerStatus(states: TabStates, article: Article): TabStates {
  const fresh = tabStatesOf(article);
  const merged = { ...states };
  for (const locale of ARTICLE_TAB_ORDER) {
    merged[locale] = {
      ...states[locale],
      status: fresh[locale].status,
      stale: fresh[locale].stale,
      live: fresh[locale].live,
    };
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
