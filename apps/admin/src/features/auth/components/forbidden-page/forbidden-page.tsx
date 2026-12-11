import { ShieldAlert } from 'lucide-react';
import { Link } from 'react-router';
import { useTranslations } from 'use-intl';
import styles from './forbidden-page.module.css';

/** Shown when the signed-in role may not open a page. */
export function ForbiddenPage() {
  const t = useTranslations('forbidden');
  return (
    <section className={styles.page}>
      <ShieldAlert aria-hidden="true" className={styles.icon} />
      <h1 className={styles.title}>{t('title')}</h1>
      <p>{t('message')}</p>
      <Link to="/" className={styles.link}>
        {t('back')}
      </Link>
    </section>
  );
}
