import type { ScheduleConflict } from '@motorent/contracts/holds';
import { TriangleAlert } from 'lucide-react';
import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import styles from './conflict-warning.module.css';
import { useConflictWarning } from './use-conflict-warning';

export interface ConflictWarningProps {
  conflicts: readonly ScheduleConflict[];
  onHoldAnyway: () => void;
  onRevise: () => void;
  busy: boolean;
  /** The button that saves despite the clash; "Vẫn giữ xe" by default. */
  confirmLabel?: string | undefined;
}

/** The bike is taken for part of that time: staff decide, the shop may still want the hold. */
export function ConflictWarning({
  conflicts,
  onHoldAnyway,
  onRevise,
  busy,
  confirmLabel,
}: ConflictWarningProps) {
  const t = useTranslations('holds');
  const lines = useConflictWarning(conflicts);
  return (
    <div role="alert" className={styles.warning}>
      <p className={styles.title}>
        <TriangleAlert aria-hidden="true" className={styles.icon} />
        {t('conflictTitle')}
      </p>
      <ul className={styles.list}>
        {lines.map((line) => (
          <li key={line.key}>{line.text}</li>
        ))}
      </ul>
      <div className={styles.actions}>
        <Button variant="ghost" type="button" onClick={onRevise}>
          {t('revise')}
        </Button>
        <Button variant="danger" type="button" loading={busy} onClick={onHoldAnyway}>
          {confirmLabel ?? t('holdAnyway')}
        </Button>
      </div>
    </div>
  );
}
