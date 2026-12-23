import type { ArticleTarget } from '@motorent/contracts/articles';
import type { SiteLocale } from '@motorent/contracts/locales';
import type { ReactNode } from 'react';
import { Controller } from 'react-hook-form';
import { Link } from 'react-router';
import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { TextField } from '~/components/ui/text-field/text-field';
import type { TabState } from '../../model/tab-states';
import type { EditorForm } from '../../model/use-article-editor';
import { hasBackTranslation } from '../../model/editor-values';
import { useTranslationForm } from '../../model/use-translation-form';
import { BodyEditor } from '../body-editor/body-editor';
import { BackTranslationField } from './back-translation-field/back-translation-field';
import styles from './translation-tab.module.css';

export interface TranslationTabProps {
  form: EditorForm;
  locale: SiteLocale;
  tab: TabState;
  articleId: string | null;
  target: ArticleTarget;
  /** The tab has typing the server has not seen. */
  dirty: boolean;
  isSaving: boolean;
  onSave: () => void;
  /** Someone else saved this tab first: the typing stays until the user asks for their version. */
  hasConflict: boolean;
  isReloading: boolean;
  onReload: () => void;
  onPreviewFailure: (error: unknown) => void;
  /** Publish, take down and versions (the owner's controls) go here. */
  publishBar?: ReactNode;
}

/** One language of an article: its four fields, "Lưu nháp" and "Xem thử". */
export function TranslationTab({
  form,
  locale,
  tab,
  articleId,
  target,
  dirty,
  isSaving,
  onSave,
  hasConflict,
  isReloading,
  onReload,
  onPreviewFailure,
  publishBar,
}: TranslationTabProps) {
  const t = useTranslations('content');
  const fields = useTranslationForm({
    form,
    locale,
    tab,
    articleId,
    target,
    dirty,
    onPreviewFailure,
  });
  return (
    <form
      className={styles.tab}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        onSave();
      }}
    >
      {tab.stale && locale !== 'vi' && (
        <p role="status" className={styles.stale}>
          {t('staleLabel')}{' '}
          <Link to="?tab=vi" replace className={styles.staleLink}>
            {t('staleLink')}
          </Link>
        </p>
      )}
      {hasConflict && (
        <div role="alert" className={styles.conflict}>
          <p className={styles.conflictTitle}>{t('changed.title')}</p>
          <p>{t('changed.body')}</p>
          <Button variant="ghost" size="sm" loading={isReloading} onClick={onReload}>
            {t('changed.reload')}
          </Button>
        </div>
      )}
      {tab.bodyUnreadable && (
        <p role="alert" className={styles.unreadable}>
          {t('bodyUnreadable')}
        </p>
      )}
      {fields.showsTitle && (
        <TextField
          label={t('fields.title')}
          autoComplete="off"
          error={fields.errors.title}
          {...fields.titleField}
        />
      )}
      {fields.showsSlug && (
        <TextField
          label={t('fields.slug')}
          hint={t('fields.slugHint')}
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          error={fields.errors.slug}
          {...fields.slugField}
        />
      )}
      <TextField
        label={t('fields.description')}
        hint={fields.descriptionCount}
        autoComplete="off"
        error={fields.errors.description}
        {...fields.descriptionField}
      />
      <div className={styles.body}>
        <span className={styles.bodyLabel}>{t('fields.body')}</span>
        <Controller
          control={fields.control}
          name={fields.bodyName}
          render={({ field }) => (
            <BodyEditor
              value={field.value}
              onChange={(body) => {
                fields.clearBodyError();
                field.onChange(body);
              }}
              articleId={articleId}
              locale={locale}
            />
          )}
        />
        {fields.showsFaqHint && <p className={styles.hint}>{t('faqHint')}</p>}
        {fields.errors.body !== undefined && (
          <p className={styles.bodyError}>{fields.errors.body}</p>
        )}
      </div>
      {hasBackTranslation(locale) && <BackTranslationField form={form} locale={locale} tab={tab} />}
      <div className={styles.actions}>
        <Button variant="accent" type="submit" loading={isSaving}>
          {t('saveDraft')}
        </Button>
        <Button
          variant="ghost"
          disabled={fields.preview.needsSave}
          loading={fields.preview.pending}
          onClick={() => void fields.preview.start()}
        >
          {t('preview')}
        </Button>
      </div>
      {fields.preview.needsSave && <p className={styles.hint}>{t('previewNeedsSave')}</p>}
      {fields.preview.link !== null && (
        <a
          href={fields.preview.link}
          target="_blank"
          rel="noreferrer"
          className={styles.previewLink}
        >
          {t('previewLink')}
        </a>
      )}
      <div className={styles.publishBar}>{publishBar}</div>
    </form>
  );
}
