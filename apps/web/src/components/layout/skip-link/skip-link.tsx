import { useTranslations } from 'next-intl';
import styles from './skip-link.module.css';

/** The first stop of the keyboard: straight to the page's content (WCAG 2.4.1). */
export function SkipLink() {
  const t = useTranslations('site');
  return (
    <a href="#main" className={styles.skip}>
      {t('skipToContent')}
    </a>
  );
}
