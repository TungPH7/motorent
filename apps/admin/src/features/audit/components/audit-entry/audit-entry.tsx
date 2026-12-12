import type { AuditLogEntry } from '@motorent/contracts/audit';
import { Link } from 'react-router';
import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import styles from './audit-entry.module.css';
import { useAuditEntry } from './use-audit-entry';

/** Who did what to which record, and when; the changed fields on demand. */
export function AuditEntry({ entry }: { entry: AuditLogEntry }) {
  const t = useTranslations('audit');
  const row = useAuditEntry(entry);
  const name = entry.label ?? entry.entityId;
  return (
    <li className={styles.row}>
      <span className={styles.head}>
        <span className={styles.action}>{row.action}</span>
        <span className={styles.muted}>
          {entry.actor.displayName} · {row.when}
        </span>
      </span>
      <span>
        {row.entity}:{' '}
        {row.href === null ? (
          name
        ) : (
          <Link to={row.href} className={styles.link}>
            {name}
          </Link>
        )}
      </span>
      {row.changes.length > 0 && (
        <Button variant="ghost" size="sm" aria-expanded={row.open} onClick={row.toggle}>
          {row.open ? t('hideChanges') : t('showChanges')}
        </Button>
      )}
      {row.open && (
        <ul className={styles.changes}>
          {row.changes.map((change) => (
            <li key={change}>{change}</li>
          ))}
        </ul>
      )}
    </li>
  );
}
