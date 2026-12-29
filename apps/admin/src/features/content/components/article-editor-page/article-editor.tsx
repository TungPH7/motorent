import type { Article, ArticleTarget } from '@motorent/contracts/articles';
import { useTranslations } from 'use-intl';
import { PageHeader } from '~/components/ui/page-header/page-header';
import { BodyFlushContext } from '../../model/body-flush';
import { useArticleEditor } from '../../model/use-article-editor';
import { GuideDetails } from '../guide-details/guide-details';
import { PublishBar } from '../publish-bar/publish-bar';
import { TranslationTab } from '../translation-tab/translation-tab';
import styles from './article-editor-page.module.css';
import { LeaveDialog } from './leave-dialog';
import { LocaleTabs, localeTabId, localePanelId } from './locale-tabs';

export interface ArticleEditorProps {
  /** The loaded article; null for a new one. */
  article: Article | null;
  /** What the article is for; for a new one, what it will be created for. */
  target: ArticleTarget;
  /** The model a model description is about. */
  modelName: string | null;
}

/** The article with its six tabs. */
export function ArticleEditor({ article, target, modelName }: ArticleEditorProps) {
  const t = useTranslations('content');
  const editor = useArticleEditor(article, target);
  const { locale, tabs, dirtyLocales } = editor;
  // The screen is named after what is written: a page, a model, or "new"/"edit" for a guide.
  const heading = (() => {
    switch (target.kind) {
      case 'PAGE':
        return t(`pages.${target.page}`);
      case 'MODEL':
        return modelName ?? '';
      case 'GUIDE':
        return editor.isNew ? t('createTitle') : t('editTitle');
    }
  })();
  return (
    <section className={styles.page}>
      <PageHeader title={heading} back={{ to: '/content', label: t('back') }} />
      {article !== null && article.guide !== null && (
        <GuideDetails
          articleId={article.id}
          guide={article.guide}
          onSaved={editor.publication.clearTopicProblem}
        />
      )}
      <LocaleTabs active={locale} tabs={tabs} locked={editor.isNew} onSelect={editor.selectTab} />
      {editor.isNew && <p className={styles.hint}>{t('newTabsHint')}</p>}
      <div
        role="tabpanel"
        id={localePanelId(locale)}
        aria-labelledby={localeTabId(locale)}
        className={styles.panel}
      >
        <BodyFlushContext value={editor.bodyFlush}>
          <TranslationTab
            // Each tab mounts fresh, so it starts from its own typing in the form.
            key={locale}
            form={editor.form}
            locale={locale}
            tab={tabs[locale]}
            articleId={editor.articleId}
            target={target}
            dirty={dirtyLocales.includes(locale)}
            isSaving={editor.isSaving}
            onSave={() => void editor.save()}
            hasConflict={editor.hasConflict}
            isReloading={editor.isReloading}
            onReload={() => void editor.reload()}
            onPreviewFailure={(error) => editor.showFailure(locale, error)}
            publishBar={
              editor.articleId === null ? undefined : (
                <PublishBar
                  articleId={editor.articleId}
                  locale={locale}
                  tab={tabs[locale]}
                  dirty={dirtyLocales.includes(locale)}
                  publication={editor.publication}
                  topicProblem={editor.publication.topicProblem}
                />
              )
            }
          />
        </BodyFlushContext>
      </div>
      <LeaveDialog
        open={editor.guard.isAsking}
        onStay={editor.guard.stay}
        onLeave={editor.guard.leave}
      />
    </section>
  );
}
