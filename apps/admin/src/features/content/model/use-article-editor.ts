import { ARTICLE_TAB_ORDER, type Article, type ArticleTarget } from '@motorent/contracts/articles';
import { ERROR_CODES } from '@motorent/contracts/errors';
import type { SiteLocale } from '@motorent/contracts/locales';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm, useWatch, type FieldPath, type UseFormReturn } from 'react-hook-form';
import { useNavigate, useSearchParams } from 'react-router';
import { useToast } from '~/components/ui/toast/use-toast';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { applyServerErrors } from '~/lib/forms/apply-server-errors';
import { formResolver } from '~/lib/forms/form-resolver';
import { ApiError } from '~/lib/http/api-error';
import { errorMessage } from '~/lib/http/error-message';
import { articlesApi } from '../api/articles-api';
import { ARTICLE_TARGETS_KEY, articleListKey } from './articles-query';
import {
  draftOf,
  editorValuesOf,
  editorValuesSchema,
  replaceTab,
  sameValues,
  tabFromParam,
  translationOf,
  valuesOf,
  type EditorValues,
  type TranslationValues,
} from './editor-values';
import { createBodyFlush } from './body-flush';
import { heldViRevision, isTabDirty, mergeServerArticle, tabStatesOf } from './tab-states';
import { useLeaveGuard } from './use-leave-guard';
import { usePublication } from './use-publication';

export type EditorForm = UseFormReturn<EditorValues, unknown, EditorValues>;

interface SaveInput {
  locale: SiteLocale;
  values: ReturnType<typeof draftOf>;
  baseRevision: number | null;
  /** The `viRevision` of the Vietnamese text this editor holds (`heldViRevision`); the vi tab sends none. */
  seenViRevision: number;
}

/**
 * ADM-CMS02: one form holds the typing of all six tabs, so switching tabs loses nothing. `article`
 * is null on /content/new, where the first save creates the article for `newTarget`.
 */
export function useArticleEditor(article: Article | null, newTarget: ArticleTarget) {
  const t = useDynamicTranslations();
  const toast = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const locale = tabFromParam(searchParams.get('tab'));

  const [tabs, setTabs] = useState(() => tabStatesOf(article));
  const [conflicts, setConflicts] = useState<readonly SiteLocale[]>([]);
  const form: EditorForm = useForm<EditorValues>({
    resolver: formResolver<EditorValues, EditorValues>(editorValuesSchema),
    defaultValues: editorValuesOf(article?.translations ?? []),
  });
  // Subscribing re-renders on every keystroke; the values themselves are read whole.
  useWatch({ control: form.control });
  const typed = form.getValues();
  const dirtyLocales = ARTICLE_TAB_ORDER.filter((tab) => isTabDirty(tabs[tab], typed[tab]));
  const [bodyFlush] = useState(createBodyFlush);
  // Asked when the user leaves: what the editors still hold is sent first, and an editor with text
  // the form does not have counts as unsaved.
  const guard = useLeaveGuard(
    () =>
      bodyFlush.hasRefused() ||
      ARTICLE_TAB_ORDER.some((tab) => isTabDirty(tabs[tab], form.getValues(tab))),
    bodyFlush.flushAll,
  );

  const saving = useMutation({
    mutationFn: ({ locale: target, values, baseRevision, seenViRevision }: SaveInput) =>
      article === null
        ? articlesApi.create({
            target: newTarget,
            locale: target,
            draft: values,
          })
        : articlesApi.saveTranslation(article.id, target, {
            baseRevision,
            ...(target === 'vi' ? {} : { seenViRevision }),
            ...values,
          }),
  });
  const reloading = useMutation({ mutationFn: articlesApi.get });

  /** `POST /articles` names its fields under the request's `draft`. */
  const DRAFT_PREFIX = /^draft\./;

  /** Field errors of the api name the field (`slug`); the form names it with its tab (`en.slug`). */
  const errorsOf = (target: SiteLocale): Pick<EditorForm, 'setError'> => ({
    setError: (name, error, options) =>
      form.setError(
        `${target}.${name.replace(DRAFT_PREFIX, '')}` as FieldPath<EditorValues>,
        error,
        options,
      ),
  });

  /** Shows a failed call: the conflict notice, errors under their fields, or a toast. */
  const showFailure = (target: SiteLocale, error: unknown) => {
    if (error instanceof ApiError && error.code === ERROR_CODES.ARTICLE_CHANGED) {
      setConflicts((previous) => [...previous.filter((other) => other !== target), target]);
      return;
    }
    if (!applyServerErrors(errorsOf(target), error, t)) {
      toast.show(errorMessage(t, error), 'error');
    }
  };

  const afterCreate = async (created: Article) => {
    guard.allowNextMove();
    toast.show(t('content.created'), 'info');
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: articleListKey() }),
      queryClient.invalidateQueries({ queryKey: ARTICLE_TARGETS_KEY }),
    ]);
    await navigate(`/content/${created.id}?tab=${locale}`, { replace: true });
  };

  /** Someone wrote the article for this page or model first: say so, and go to the list. */
  const afterExists = async (error: unknown) => {
    guard.allowNextMove();
    toast.show(errorMessage(t, error), 'error');
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: articleListKey() }),
      queryClient.invalidateQueries({ queryKey: ARTICLE_TARGETS_KEY }),
    ]);
    await navigate('/content', { replace: true });
  };

  const afterSave = (saved: Article, sent: TranslationValues) => {
    setTabs((previous) => mergeServerArticle(previous, saved, locale));
    // Typing that came in while the request ran stays; it is still unsaved.
    if (sameValues(form.getValues(locale), sent)) {
      const stored = valuesOf(translationOf(saved, locale));
      form.reset(replaceTab(form.getValues(), locale, stored));
    }
    void queryClient.invalidateQueries({ queryKey: articleListKey() });
    toast.show(t('content.saved', { language: t(`content.locales.${locale}`) }), 'info');
  };

  /** "Lưu nháp": the saved article, or null when nothing was saved (and the user was told why). */
  const saveCurrent = async (): Promise<Article | null> => {
    // The body editor sends typing a moment after the last key: take what it still holds first.
    bodyFlush.flushAll();
    if (bodyFlush.hasRefused() || !(await form.trigger(locale))) {
      toast.show(t('common.checkFields'), 'error');
      return null;
    }
    const values = form.getValues(locale);
    try {
      const saved = await saving.mutateAsync({
        locale,
        values: draftOf(locale, values, tabs[locale].values),
        baseRevision: tabs[locale].revision,
        seenViRevision: heldViRevision(tabs),
      });
      if (article === null) await afterCreate(saved);
      else afterSave(saved, values);
      return saved;
    } catch (error) {
      if (
        article === null &&
        error instanceof ApiError &&
        error.code === ERROR_CODES.CONFLICT_ARTICLE_EXISTS
      ) {
        await afterExists(error);
      } else {
        showFailure(locale, error);
      }
      return null;
    }
  };

  const save = async () => {
    await saveCurrent();
  };

  const publication = usePublication({
    articleId: article?.id ?? null,
    locale,
    form,
    tabs,
    setTabs,
    bodyFlush,
    saveCurrent,
    showFailure,
  });

  /** After a conflict: the tab starts over from what the other person saved. */
  const reload = async () => {
    if (article === null) return;
    try {
      const fresh = await reloading.mutateAsync(article.id);
      setTabs((previous) => mergeServerArticle(previous, fresh, locale));
      form.reset(replaceTab(form.getValues(), locale, valuesOf(translationOf(fresh, locale))));
      setConflicts((previous) => previous.filter((other) => other !== locale));
    } catch (error) {
      toast.show(errorMessage(t, error), 'error');
    }
  };

  return {
    form,
    bodyFlush,
    articleId: article?.id ?? null,
    isNew: article === null,
    locale,
    tabs,
    dirtyLocales,
    selectTab: (next: SiteLocale) => setSearchParams({ tab: next }, { replace: true }),
    save,
    isSaving: saving.isPending,
    publication,
    hasConflict: conflicts.includes(locale),
    reload,
    isReloading: reloading.isPending,
    showFailure,
    guard,
  };
}
