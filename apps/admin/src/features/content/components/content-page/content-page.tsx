import { Plus } from 'lucide-react';
import { Link } from 'react-router';
import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { ButtonLink } from '~/components/ui/button/button-link';
import { PageHeader } from '~/components/ui/page-header/page-header';
import styles from './content-page.module.css';
import { LocaleChips } from './locale-chips';
import { TargetRows } from './target-rows';
import { useContentPage } from './use-content-page';

/** ADM-CMS01: the site's pages, the guides and the model descriptions, with the state of every language. */
export function ContentPage() {
  const t = useTranslations();
  const { guides, pageRows, modelRows, isLoading, loaded, errorText, retry } = useContentPage();
  return (
    <section className={styles.page}>
      <PageHeader title={t('content.title')} subtitle={t('content.subtitle')} />
      {isLoading && <p role="status">{t('common.loading')}</p>}
      {errorText !== null && (
        <div role="alert" className={styles.error}>
          <p>{errorText}</p>
          <Button variant="ghost" size="sm" onClick={retry}>
            {t('common.retry')}
          </Button>
        </div>
      )}
      {loaded && (
        <>
          <section aria-label={t('content.sections.pages')} className={styles.section}>
            <h2 className={styles.sectionTitle}>{t('content.sections.pages')}</h2>
            <TargetRows rows={pageRows} />
          </section>
          <section aria-label={t('content.sections.guides')} className={styles.section}>
            <div className={styles.sectionHead}>
              <h2 className={styles.sectionTitle}>{t('content.sections.guides')}</h2>
              <ButtonLink variant="accent" to="/content/new">
                <Plus aria-hidden="true" className={styles.addIcon} />
                {t('content.writeGuide')}
              </ButtonLink>
            </div>
            {guides.length === 0 && <p>{t('content.empty')}</p>}
            <ul className={styles.list}>
              {guides.map((article) => (
                <li key={article.id}>
                  <Link to={`/content/${article.id}`} className={styles.card}>
                    <span className={styles.name}>
                      {article.title === '' ? t('content.untitled') : article.title}
                    </span>
                    <span className={styles.kind}>{t(`content.kinds.${article.target.kind}`)}</span>
                    <LocaleChips tabs={article.tabs} />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
          <section aria-label={t('content.sections.models')} className={styles.section}>
            <h2 className={styles.sectionTitle}>{t('content.sections.models')}</h2>
            <TargetRows rows={modelRows} />
          </section>
        </>
      )}
    </section>
  );
}
