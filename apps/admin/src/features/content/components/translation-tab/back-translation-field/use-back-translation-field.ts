import { BACK_TRANSLATION_MAX } from '@motorent/contracts/articles';
import type { SiteLocale } from '@motorent/contracts/locales';
import { fieldName } from '../../../model/editor-values';
import type { TabState } from '../../../model/tab-states';
import type { EditorForm } from '../../../model/use-article-editor';

export interface BackTranslationFieldArgs {
  form: EditorForm;
  locale: SiteLocale;
  /** What the server last said about this tab. */
  tab: TabState;
}

/** The registered text area of one tab's back translation, and the revision it is stale from. */
export function useBackTranslationField({ form, locale, tab }: BackTranslationFieldArgs) {
  const { backTranslationRevision, revision } = tab;
  const isStale =
    revision !== null && backTranslationRevision !== null && revision > backTranslationRevision;
  return {
    field: form.register(fieldName(locale, 'backTranslation')),
    maxLength: BACK_TRANSLATION_MAX,
    /** The revision the text was written for, when the draft has moved on since. */
    staleFrom: isStale ? backTranslationRevision : null,
    error: form.formState.errors[locale]?.backTranslation?.message,
  };
}
