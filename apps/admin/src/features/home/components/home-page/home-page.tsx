import type { Role } from '@motorent/contracts/roles';
import { useTranslations } from 'use-intl';
import { AlertsCard } from '../alerts-card/alerts-card';
import { TodayLists } from '../today-lists/today-lists';
import styles from './home-page.module.css';

export interface HomePageProps {
  displayName: string;
  userRole: Role | undefined;
}

/** Hôm nay (ADM-HOME01): what needs doing, then the bikes going out and coming back. */
export function HomePage({ displayName, userRole }: HomePageProps) {
  const t = useTranslations('home');
  return (
    <section className={styles.page}>
      <h1 className={styles.title}>{t('title')}</h1>
      <p className={styles.greeting}>{t('greeting', { name: displayName })}</p>
      <AlertsCard isOwner={userRole === 'OWNER'} />
      <TodayLists />
    </section>
  );
}
