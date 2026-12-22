import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { PageHeader } from '~/components/ui/page-header/page-header';
import styles from './article-editor-page.module.css';
import { ArticleEditor } from './article-editor';
import { useArticleEditorPage } from './use-article-editor-page';

/** ADM-CMS02: the article (or a new one), one tab per language. */
export function ArticleEditorPage() {
  const t = useTranslations();
  const { id, article, target, modelName, isLoading, notFound, errorText, retry } =
    useArticleEditorPage();
  if (isLoading) return <p role="status">{t('common.loading')}</p>;
  if (notFound || (errorText === null && target === null)) {
    return (
      <section className={styles.page}>
        <PageHeader
          title={t('notFound.title')}
          back={{ to: '/content', label: t('content.back') }}
        />
      </section>
    );
  }
  if (errorText !== null || target === null) {
    return (
      <section className={styles.page}>
        <PageHeader
          title={t('content.editTitle')}
          back={{ to: '/content', label: t('content.back') }}
        />
        <div role="alert" className={styles.error}>
          <p>{errorText}</p>
          <Button variant="ghost" size="sm" onClick={retry}>
            {t('common.retry')}
          </Button>
        </div>
      </section>
    );
  }
  // Keyed by the id: another article starts the form over.
  return (
    <ArticleEditor key={id ?? 'new'} article={article} target={target} modelName={modelName} />
  );
}
