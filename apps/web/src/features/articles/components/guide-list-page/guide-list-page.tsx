import type { PublicArticleEntry } from '@motorent/contracts/public-articles';
import { useTranslations } from 'next-intl';
import { ROUTES } from '~/config/routes';
import { Link } from '~/i18n/navigation';
import page from '~/styles/page.module.css';
import styles from './guide-list-page.module.css';

export interface GuideListPageProps {
  /** The guides of the page's language, in the order to show. */
  entries: readonly PublicArticleEntry[];
}

/** The guides published in this language: each one's title and description, linking to it. */
export function GuideListPage({ entries }: GuideListPageProps) {
  const t = useTranslations('guides');
  return (
    <main id="main" className={`${page.container} ${page.main} ${page.stack}`}>
      <div>
        <h1 className={page.title}>{t('title')}</h1>
        <p className={page.lead}>{t('description')}</p>
      </div>
      <ul role="list" className={styles.list}>
        {entries.map((entry) => (
          <li key={entry.id} className={styles.item}>
            <h2 className={page.heading}>
              <Link href={ROUTES.guide(entry.slug)} className={styles.link}>
                {entry.title}
              </Link>
            </h2>
            <p>{entry.description}</p>
          </li>
        ))}
      </ul>
    </main>
  );
}
