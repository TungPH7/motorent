import type { ReactNode } from 'react';
import { useTranslations } from 'use-intl';
import { Badge } from '../badge/badge';
import { Button } from '../button/button';
import { SwitchField } from '../switch-field/switch-field';
import styles from './list-row.module.css';

export interface ListRowProps {
  /** Name of the record, for the labels of the switch and the edit button. */
  name: string;
  /** What the row shows: name, amount, address… */
  children: ReactNode;
  isActive: boolean;
  isSaving: boolean;
  onToggle: (isActive: boolean) => void;
  onEdit: () => void;
}

/** A record of a settings list: its details, an "in use" switch and an edit button. */
export function ListRow({ name, children, isActive, isSaving, onToggle, onEdit }: ListRowProps) {
  const t = useTranslations('common');
  return (
    <div className={styles.row}>
      <div className={styles.main}>
        {children}
        {!isActive && <Badge>{t('inactive')}</Badge>}
      </div>
      <div className={styles.tools}>
        <SwitchField
          label={t('active')}
          aria-label={t('activeOf', { name })}
          checked={isActive}
          disabled={isSaving}
          onChange={(event) => onToggle(event.target.checked)}
        />
        <Button variant="ghost" size="sm" aria-label={t('editOf', { name })} onClick={onEdit}>
          {t('edit')}
        </Button>
      </div>
    </div>
  );
}
