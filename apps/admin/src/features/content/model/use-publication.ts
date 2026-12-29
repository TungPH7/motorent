import type { Article } from '@motorent/contracts/articles';
import { ERROR_CODES } from '@motorent/contracts/errors';
import type { SiteLocale } from '@motorent/contracts/locales';
import { useQueryClient } from '@tanstack/react-query';
import { useState, type Dispatch, type SetStateAction } from 'react';
import type { FieldPath } from 'react-hook-form';
import { useToast } from '~/components/ui/toast/use-toast';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { ApiError } from '~/lib/http/api-error';
import { articlesApi } from '../api/articles-api';
import { articleKey, articleListKey, articleVersionsPrefix } from './articles-query';
import { replaceTab, translationOf, valuesOf, type EditorValues } from './editor-values';
import { fieldProblemsOf, topicProblemOf } from './publish-problems';
import { isTabDirty, mergeServerArticle, mergeServerStatus, type TabStates } from './tab-states';
import type { BodyFlush } from './body-flush';
import type { EditorForm } from './use-article-editor';

export type PublicationAction = 'publish' | 'unpublish' | 'restore' | 'dismiss';

export interface PublicationArgs {
  articleId: string | null;
  locale: SiteLocale;
  form: EditorForm;
  tabs: TabStates;
  setTabs: Dispatch<SetStateAction<TabStates>>;
  bodyFlush: BodyFlush;
  /** Saves the open tab like "Lưu nháp" does; the saved article, or null when it did not save. */
  saveCurrent: () => Promise<Article | null>;
  /** The notice for a failed call (a conflict, or a toast). */
  showFailure: (locale: SiteLocale, error: unknown) => void;
}

/**
 * The owner's actions on the open tab: publish, take off the web, restore a version, dismiss the
 * "Vietnamese changed" label. Each one leaves the tab's chip, the list and the versions as the
 * server now has them.
 */
export function usePublication({
  articleId,
  locale,
  form,
  tabs,
  setTabs,
  bodyFlush,
  saveCurrent,
  showFailure,
}: PublicationArgs) {
  const t = useDynamicTranslations();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [pending, setPending] = useState<PublicationAction | null>(null);
  const [topicProblem, setTopicProblem] = useState<string | null>(null);
  const language = t(`content.locales.${locale}`);

  /** Runs `action` with `pending` set, and answers its result or null when it failed. */
  const run = async <T>(
    name: PublicationAction,
    action: (id: string) => Promise<T>,
    onError: (error: unknown) => void = (error) => showFailure(locale, error),
  ): Promise<T | null> => {
    if (articleId === null || pending !== null) return null;
    setPending(name);
    try {
      return await action(articleId);
    } catch (error) {
      onError(error);
      return null;
    } finally {
      setPending(null);
    }
  };

  /** The server's copy of the article goes to the cache; the list and versions read again. */
  const remember = (updated: Article) => {
    queryClient.setQueryData(articleKey(updated.id), updated);
    void queryClient.invalidateQueries({ queryKey: articleListKey() });
    void queryClient.invalidateQueries({ queryKey: articleVersionsPrefix(updated.id) });
  };

  const showProblems = (error: unknown) => {
    const refused = error instanceof ApiError && error.code === ERROR_CODES.ARTICLE_NOT_PUBLISHABLE;
    const problems = refused ? fieldProblemsOf(error, t) : [];
    const topic = refused ? topicProblemOf(error, t) : null;
    setTopicProblem(topic);
    if (problems.length === 0 && topic === null) {
      showFailure(locale, error);
      return;
    }
    for (const { field, message } of problems) {
      form.setError(`${locale}.${field}` as FieldPath<EditorValues>, { type: 'server', message });
    }
    toast.show(t(`errors.${ERROR_CODES.ARTICLE_NOT_PUBLISHABLE}`), 'error');
  };

  const publish = async () => {
    setTopicProblem(null);
    // What the body editor still holds goes into the form first, so it counts as typing.
    bodyFlush.flushAll();
    let revision = tabs[locale].revision;
    if (bodyFlush.hasRefused() || isTabDirty(tabs[locale], form.getValues(locale))) {
      // Only a revision the user has seen saved goes on the web.
      const saved = await saveCurrent();
      const savedRevision = saved === null ? undefined : translationOf(saved, locale)?.revision;
      if (savedRevision === undefined) return;
      revision = savedRevision;
    }
    if (revision === null) return;
    const sent = revision;
    const published = await run(
      'publish',
      (id) => articlesApi.publish(id, locale, sent),
      showProblems,
    );
    if (published === null) return;
    remember(published);
    setTabs((previous) => mergeServerStatus(previous, published));
    toast.show(t('content.publish.published', { language }), 'info');
  };

  const unpublish = async () => {
    const updated = await run('unpublish', (id) => articlesApi.unpublish(id, locale));
    if (updated === null) return false;
    remember(updated);
    setTabs((previous) => mergeServerStatus(previous, updated));
    toast.show(t('content.publish.unpublished', { language }), 'info');
    return true;
  };

  const dismissStale = async () => {
    const updated = await run('dismiss', (id) => articlesApi.dismissStale(id, locale));
    if (updated === null) return;
    remember(updated);
    setTabs((previous) => mergeServerStatus(previous, updated));
  };

  /** Copies a version into the draft; the tab's form starts over from it, like "Tải bản mới". */
  const restore = async (number: number) => {
    const base = tabs[locale].revision;
    if (base === null) return false;
    const restored = await run('restore', (id) => articlesApi.restore(id, locale, number, base));
    if (restored === null) return false;
    remember(restored);
    setTabs((previous) => mergeServerArticle(previous, restored, locale));
    form.reset(replaceTab(form.getValues(), locale, valuesOf(translationOf(restored, locale))));
    toast.show(t('content.publish.restored', { language }), 'info');
    return true;
  };

  return {
    pending,
    publish,
    unpublish,
    dismissStale,
    restore,
    topicProblem,
    clearTopicProblem: () => setTopicProblem(null),
  };
}
