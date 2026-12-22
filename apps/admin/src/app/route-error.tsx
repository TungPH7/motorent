import { TriangleAlert } from 'lucide-react';
import { useTranslations } from 'use-intl';
import styles from './route-error.module.css';

/**
 * Shown when a screen crashes while it draws, in place of the router's own English page. A plain
 * link, not a router one: the router that failed is not trusted to take the user home.
 */
export function RouteError() {
  const t = useTranslations('routeError');
  return (
    <section role="alert" className={styles.page}>
      <TriangleAlert aria-hidden="true" className={styles.icon} />
      <h1 className={styles.title}>{t('title')}</h1>
      <p>{t('message')}</p>
      <a href="/" className={styles.link}>
        {t('back')}
      </a>
    </section>
  );
}
