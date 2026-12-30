import { useTranslations } from 'next-intl';
import { Link } from '~/i18n/navigation';
import print from '../paper/paper-type.module.css';
import styles from './guide-pager.module.css';
import { PageCorner } from './page-corner';

export interface GuidePagerProps {
  page: number;
  pages: number;
  /** The address of a page of this list, the first included. */
  hrefOf: (page: number) => string;
}

/** Real links to every page, and the next one on the corner a reader turns. */
export function GuidePager({ page, pages, hrefOf }: GuidePagerProps) {
  const t = useTranslations('guides.pager');
  if (pages <= 1) return null;
  const numbers = Array.from({ length: pages }, (_, index) => index + 1);
  return (
    <nav aria-label={t('label')} className={styles.pager}>
      <ol role="list" className={styles.numbers}>
        {numbers.map((number) => (
          <li key={number}>
            <Link
              href={hrefOf(number)}
              className={`${print.link} ${styles.number}`}
              aria-label={t('page', { page: number })}
              aria-current={number === page ? 'page' : undefined}
            >
              {number}
            </Link>
          </li>
        ))}
      </ol>
      {page < pages ? (
        <Link href={hrefOf(page + 1)} rel="next" className={`${print.link} ${styles.turn}`}>
          {t('older')}
          <PageCorner />
        </Link>
      ) : (
        <Link href={hrefOf(page - 1)} rel="prev" className={`${print.link} ${styles.back}`}>
          {t('newer')}
        </Link>
      )}
    </nav>
  );
}
