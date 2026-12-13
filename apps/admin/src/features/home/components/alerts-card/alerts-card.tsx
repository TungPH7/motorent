import { useState } from 'react';
import { Link } from 'react-router';
import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { AcknowledgeDialog } from './acknowledge-dialog';
import styles from './alerts-card.module.css';
import { useAlertsCard } from './use-alerts-card';

/** "Cần xử lý" on Hôm nay: each alert in a sentence, with where it is dealt with. */
export function AlertsCard({ isOwner }: { isOwner: boolean }) {
  const t = useTranslations('home.alerts');
  const tc = useTranslations('common');
  const card = useAlertsCard(isOwner);
  const [seeing, setSeeing] = useState<string | null>(null);
  if (card.failed) {
    return (
      <section aria-labelledby="home-alerts" className={styles.card}>
        <h2 id="home-alerts" className={styles.title}>
          {t('title')}
        </h2>
        <div role="alert" className={styles.failed}>
          <p>{t('loadError')}</p>
          <Button variant="ghost" size="sm" onClick={card.retry}>
            {tc('retry')}
          </Button>
        </div>
      </section>
    );
  }
  if (card.lines.length === 0) return null;
  return (
    <section aria-labelledby="home-alerts" className={styles.card}>
      <h2 id="home-alerts" className={styles.title}>
        {t('title')}
      </h2>
      <ul className={styles.list}>
        {card.lines.map((line) => (
          <li key={line.alert.id} className={styles.item}>
            <span>{line.text}</span>
            <span className={styles.actions}>
              {line.href !== null && (
                <Link to={line.href} className={styles.link}>
                  {t('open')}
                </Link>
              )}
              {line.seenSubject !== null && (
                <Button variant="ghost" size="sm" onClick={() => setSeeing(line.seenSubject)}>
                  {t('seen')}
                </Button>
              )}
            </span>
          </li>
        ))}
      </ul>
      {seeing !== null && <AcknowledgeDialog subjectId={seeing} onClose={() => setSeeing(null)} />}
    </section>
  );
}
