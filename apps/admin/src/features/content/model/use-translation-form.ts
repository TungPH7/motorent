import { ARTICLE_DESCRIPTION_MAX } from '@motorent/contracts/articles';
import type { SiteLocale } from '@motorent/contracts/locales';
import { useContext, useEffect, type ChangeEvent } from 'react';
import { useWatch, type UseFormRegisterReturn } from 'react-hook-form';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { BodyFlushContext } from './body-flush';
import { fieldName } from './editor-values';
import { slugFromTitle } from './slug-autofill';
import type { EditorForm } from './use-article-editor';
import { isTabDirty, type TabState } from './tab-states';
import { usePreview } from './use-preview';

/** A registered input whose error goes away as soon as the user changes it. */
function clearingOnChange(field: UseFormRegisterReturn, clear: () => void): UseFormRegisterReturn {
  return {
    ...field,
    onChange: (event) => {
      clear();
      return field.onChange(event);
    },
  };
}

export interface TranslationFormArgs {
  form: EditorForm;
  locale: SiteLocale;
  /** What the server last said about this tab. */
  tab: TabState;
  /** Null while the article has never been saved. */
  articleId: string | null;
  /** The tab has typing the server has not seen. */
  dirty: boolean;
  onPreviewFailure: (error: unknown) => void;
}

/** The fields of one tab: registered inputs, the address that follows the title, and the preview. */
export function useTranslationForm({
  form,
  locale,
  tab,
  articleId,
  dirty,
  onPreviewFailure,
}: TranslationFormArgs) {
  const t = useDynamicTranslations();
  const { register, getValues, setValue, control, clearErrors } = form;
  const errors = form.formState.errors[locale];
  const titleName = fieldName(locale, 'title');
  const slugName = fieldName(locale, 'slug');
  const descriptionName = fieldName(locale, 'description');
  const savedSlug = tab.values.slug;

  const englishSlug = () => {
    const slug = getValues('en.slug');
    return slug === '' ? null : slug;
  };

  // A tab starts with the address it can take from elsewhere (ko, zh and ja: the English one).
  useEffect(() => {
    if (savedSlug !== '' || getValues(slugName) !== '') return;
    const suggested = slugFromTitle(getValues(titleName), locale, getValues('en.slug') || null);
    if (suggested !== '') setValue(slugName, suggested);
  }, [getValues, setValue, locale, savedSlug, slugName, titleName]);

  const title = register(titleName);
  /**
   * The address follows the title until the user types in it, and never for a tab that already has
   * an address saved: that one is the page's web address.
   */
  const onTitleChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (savedSlug === '') {
      const slug = getValues(slugName);
      const before = slugFromTitle(getValues(titleName), locale, englishSlug());
      if (slug === '' || slug === before) {
        setValue(slugName, slugFromTitle(event.target.value, locale, englishSlug()));
      }
    }
    clearErrors(titleName);
    void title.onChange(event);
  };

  const description = useWatch({ control, name: descriptionName });
  const preview = usePreview(articleId, locale, onPreviewFailure);
  const bodyFlush = useContext(BodyFlushContext);
  /** The preview shows what was saved: typing still waiting in the editor is taken first, and opens nothing. */
  const startPreview = async () => {
    bodyFlush.flushAll();
    if (bodyFlush.hasRefused() || isTabDirty(tab, getValues(locale))) return;
    await preview.start();
  };
  const bodyError = errors?.body;

  return {
    titleField: { ...title, onChange: onTitleChange },
    slugField: clearingOnChange(register(slugName), () => clearErrors(slugName)),
    descriptionField: clearingOnChange(register(descriptionName), () =>
      clearErrors(descriptionName),
    ),
    /** Typing in the body clears its error. */
    clearBodyError: () => clearErrors(fieldName(locale, 'body')),
    errors: {
      title: errors?.title?.message,
      slug: errors?.slug?.message,
      description: errors?.description?.message,
      body: bodyError === undefined ? undefined : (bodyError.message ?? t('validation.invalid')),
    },
    descriptionCount: t('content.fields.descriptionCount', {
      count: description.length,
      max: ARTICLE_DESCRIPTION_MAX,
    }),
    bodyName: fieldName(locale, 'body'),
    control,
    preview: {
      start: startPreview,
      pending: preview.pending,
      link: preview.link,
      /** The preview shows what the server saved: a tab with newer typing has to be saved first. */
      needsSave: articleId === null || tab.revision === null || dirty,
    },
  };
}
