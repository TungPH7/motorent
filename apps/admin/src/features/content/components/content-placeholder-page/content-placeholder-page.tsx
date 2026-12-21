import { useTranslations } from 'use-intl';
import styles from './content-placeholder-page.module.css';

/** Stands in for the article screens (ADM-CMS01, ADM-CMS02) until the writer is built. */
export function ContentPlaceholderPage() {
  const t = useTranslations('content');
  return (
    <section className={styles.page}>
      <h1 className={styles.title}>{t('title')}</h1>
      <p>{t('placeholder')}</p>
    </section>
  );
}
