import type { AuditLogEntry } from '@motorent/contracts/audit';
import { Link } from 'react-router';
import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import styles from './audit-entry.module.css';
import { useAuditEntry, type ChangeLine } from './use-audit-entry';

/** A changed field; an object's own changed fields below it. */
function ChangeItem({ change }: { change: ChangeLine }) {
  return (
    <li>
      {change.text}
      {change.details.length > 0 && (
        <ul className={styles.details}>
          {change.details.map((detail) => (
            <ChangeItem key={detail.key} change={detail} />
          ))}
        </ul>
      )}
    </li>
  );
}

/** Who did what to which record, and when; the changed fields on demand. */
export function AuditEntry({ entry }: { entry: AuditLogEntry }) {
  const t = useTranslations('audit');
  const row = useAuditEntry(entry);
  const shown = row.name ?? row.entity;
  const record =
    row.href === null ? (
      shown
    ) : (
      <Link to={row.href} className={styles.link}>
        {shown}
      </Link>
    );
  return (
    <li className={styles.row}>
      <span className={styles.head}>
        <span className={styles.action}>{row.action}</span>
        <span className={styles.muted}>{row.byLine}</span>
      </span>
      {row.name === null ? (
        <span>{record}</span>
      ) : (
        <span>
          {t('entityOf', { entity: row.entity })} {record}
        </span>
      )}
      {row.changes.length > 0 && (
        <Button variant="ghost" size="sm" aria-expanded={row.open} onClick={row.toggle}>
          {row.open ? t('hideChanges') : t('showChanges')}
        </Button>
      )}
      {row.open && (
        <ul className={styles.changes}>
          {row.changes.map((change) => (
            <ChangeItem key={change.key} change={change} />
          ))}
        </ul>
      )}
    </li>
  );
}
