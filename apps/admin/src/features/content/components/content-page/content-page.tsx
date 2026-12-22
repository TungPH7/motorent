import { ARTICLE_TAB_ORDER } from '@motorent/contracts/articles';
import { Plus } from 'lucide-react';
import { Link } from 'react-router';
import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { ButtonLink } from '~/components/ui/button/button-link';
import { PageHeader } from '~/components/ui/page-header/page-header';
import { StatusChip } from '../status-chip/status-chip';
import styles from './content-page.module.css';
import { useContentPage } from './use-content-page';

/** ADM-CMS01: the articles, one row each, with the state of every language. */
export function ContentPage() {
  const t = useTranslations();
  const { articles, isLoading, errorText, retry } = useContentPage();
  return (
    <section className={styles.page}>
      <PageHeader
        title={t('content.title')}
        subtitle={t('content.subtitle')}
        actions={
          <ButtonLink variant="accent" to="/content/new">
            <Plus aria-hidden="true" className={styles.addIcon} />
            {t('content.create')}
          </ButtonLink>
        }
      />
      {isLoading && <p role="status">{t('common.loading')}</p>}
      {errorText !== null && (
        <div role="alert" className={styles.error}>
          <p>{errorText}</p>
          <Button variant="ghost" size="sm" onClick={retry}>
            {t('common.retry')}
          </Button>
        </div>
      )}
      {articles?.length === 0 && <p>{t('content.empty')}</p>}
      <ul className={styles.list}>
        {articles?.map((article) => (
          <li key={article.id}>
            <Link to={`/content/${article.id}`} className={styles.card}>
              <span className={styles.name}>
                {article.title === '' ? t('content.untitled') : article.title}
              </span>
              <span className={styles.kind}>{t(`content.kinds.${article.target.kind}`)}</span>
              <span className={styles.chips}>
                {ARTICLE_TAB_ORDER.map((locale) => {
                  const tab = article.tabs.find((candidate) => candidate.locale === locale);
                  return (
                    <StatusChip
                      key={locale}
                      locale={locale}
                      status={tab?.status ?? null}
                      stale={tab?.stale ?? false}
                    />
                  );
                })}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
