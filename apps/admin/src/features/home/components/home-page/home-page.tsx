import { useTranslations } from 'use-intl';
import styles from './home-page.module.css';

/** "Hôm nay": a greeting for now; the real day view arrives in plan 6. */
export function HomePage({ displayName }: { displayName: string }) {
  const t = useTranslations('home');
  return (
    <section className={styles.page}>
      <h1 className={styles.title}>{t('title')}</h1>
      <p className={styles.greeting}>{t('greeting', { name: displayName })}</p>
    </section>
  );
}
