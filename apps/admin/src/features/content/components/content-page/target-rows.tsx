import { Link } from 'react-router';
import { useTranslations } from 'use-intl';
import styles from './content-page.module.css';
import { LocaleChips } from './locale-chips';
import type { TargetRow } from './use-content-page';

/** The rows of the pages and models sections: a name, and a chip per language or "not written". */
export function TargetRows({ rows }: { rows: readonly TargetRow[] }) {
  const t = useTranslations('content');
  return (
    <ul className={styles.list}>
      {rows.map((row) => (
        <li key={row.key}>
          <Link to={row.to} className={styles.card}>
            <span className={styles.name}>{row.name}</span>
            {row.retired && <span className={styles.kind}>{t('retired')}</span>}
            {row.article === null ? (
              <span className={styles.kind}>{t('notWritten')}</span>
            ) : (
              <LocaleChips tabs={row.article.tabs} />
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}
