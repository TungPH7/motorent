import {
  ARTICLE_TAB_ORDER,
  BACK_TRANSLATED_LOCALES,
  BACK_TRANSLATION_MAX,
  saveTranslationRequestSchema,
  type Article,
  type ArticleTranslation,
} from '@motorent/contracts/articles';
import { EMPTY_ARTICLE_BODY } from '@motorent/contracts/article-body';
import type { SiteLocale } from '@motorent/contracts/locales';
import { z } from 'zod';

/**
 * What one tab edits: a save without the revision it was read at. The back translation is always a
 * string in the form ('' for none); `draftOf` decides whether it goes to the api.
 */
export const translationValuesSchema = saveTranslationRequestSchema
  .omit({ baseRevision: true, backTranslation: true })
  .extend({ backTranslation: z.string().max(BACK_TRANSLATION_MAX) });
export type TranslationValues = z.infer<typeof translationValuesSchema>;

/** One form for the whole article: a block of values per language, named by the language code. */
export const editorValuesSchema = z.object({
  vi: translationValuesSchema,
  en: translationValuesSchema,
  ko: translationValuesSchema,
  zh: translationValuesSchema,
  ja: translationValuesSchema,
  fr: translationValuesSchema,
});
export type EditorValues = z.infer<typeof editorValuesSchema>;

export const EMPTY_TRANSLATION: TranslationValues = {
  title: '',
  slug: '',
  description: '',
  body: EMPTY_ARTICLE_BODY,
  backTranslation: '',
};

/** The form values of a saved translation; an empty tab for a language nobody has written. */
export function valuesOf(translation: ArticleTranslation | undefined): TranslationValues {
  if (translation === undefined) return EMPTY_TRANSLATION;
  const { title, slug, description, body } = translation;
  // A body that no longer parses opens empty; the tab says so (`TabState.bodyUnreadable`).
  return {
    title,
    slug,
    description,
    body: body ?? EMPTY_ARTICLE_BODY,
    backTranslation: translation.backTranslation ?? '',
  };
}

/** The dotted name of one field of one tab in the form (`en.title`). */
export function fieldName<K extends keyof TranslationValues>(
  locale: SiteLocale,
  key: K,
): `${SiteLocale}.${K}` {
  return `${locale}.${key}`;
}

/** True when two tabs hold the same title, address, description and body. */
export function sameValues(a: TranslationValues, b: TranslationValues): boolean {
  return (
    a.title === b.title &&
    a.slug === b.slug &&
    a.description === b.description &&
    a.backTranslation === b.backTranslation &&
    JSON.stringify(a.body) === JSON.stringify(b.body)
  );
}

/** True for the languages whose tab has a back translation. */
export function hasBackTranslation(locale: SiteLocale): boolean {
  return BACK_TRANSLATED_LOCALES.some((entry) => entry === locale);
}

/**
 * What a save sends for a tab: the back translation only when it was edited since the tab was
 * loaded or saved (`saved`), and null when the edited field is empty.
 */
export function draftOf(
  locale: SiteLocale,
  values: TranslationValues,
  saved: TranslationValues,
): Omit<TranslationValues, 'backTranslation'> & { backTranslation?: string | null } {
  const { backTranslation, ...rest } = values;
  if (!hasBackTranslation(locale) || backTranslation === saved.backTranslation) return rest;
  return { ...rest, backTranslation: backTranslation === '' ? null : backTranslation };
}

/** Every tab starts as the server has it. */
export function editorValuesOf(
  translations: readonly ArticleTranslation[],
): Record<SiteLocale, TranslationValues> {
  const byLocale = new Map(translations.map((translation) => [translation.locale, translation]));
  return {
    vi: valuesOf(byLocale.get('vi')),
    en: valuesOf(byLocale.get('en')),
    ko: valuesOf(byLocale.get('ko')),
    zh: valuesOf(byLocale.get('zh')),
    ja: valuesOf(byLocale.get('ja')),
    fr: valuesOf(byLocale.get('fr')),
  };
}

/** The tab named by `?tab=`; Vietnamese when it names none. */
export function tabFromParam(param: string | null): SiteLocale {
  return ARTICLE_TAB_ORDER.find((locale) => locale === param) ?? 'vi';
}

/** The form values with one tab swapped for `values`. */
export function replaceTab(
  all: EditorValues,
  locale: SiteLocale,
  values: TranslationValues,
): EditorValues {
  const next: EditorValues = { ...all };
  next[locale] = values;
  return next;
}

/** The translation of one language in an article, when it has one. */
export function translationOf(
  article: Article,
  locale: SiteLocale,
): ArticleTranslation | undefined {
  return article.translations.find((translation) => translation.locale === locale);
}
