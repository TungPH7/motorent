import type { ShopValueRef } from '@motorent/contracts/shop-values';
import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { SelectField } from '~/components/ui/select-field/select-field';
import { EditorDialog } from '../editor-dialog/editor-dialog';
import styles from './shop-value-dialog.module.css';
import { useShopValueDialog } from './use-shop-value-dialog';

export interface ShopValueDialogProps {
  open: boolean;
  onClose: () => void;
  onPick: (ref: ShopValueRef) => void;
}

function ShopValueForm({ onClose, onPick }: Omit<ShopValueDialogProps, 'open'>) {
  const t = useTranslations('content.editor.shopValue');
  const tCommon = useTranslations('common');
  const dialog = useShopValueDialog(onPick);
  return (
    <div className={styles.form}>
      <p className={styles.hint}>{t('hint')}</p>
      {dialog.loadError !== null && (
        <p role="alert" className={styles.error}>
          {t('loadError')}
        </p>
      )}
      {dialog.isEmpty && <p className={styles.hint}>{t('empty')}</p>}
      {dialog.key !== null && (
        <SelectField
          label={t('kind')}
          value={dialog.key}
          onChange={(event) => dialog.selectKey(event.target.value)}
        >
          {dialog.kinds.map((kind) => (
            <option key={kind.value} value={kind.value}>
              {kind.label}
            </option>
          ))}
        </SelectField>
      )}
      {dialog.needsModel && (
        <SelectField
          label={t('model')}
          value={dialog.modelId}
          onChange={(event) => dialog.selectModel(event.target.value)}
        >
          {dialog.models.map((model) => (
            <option key={model.value} value={model.value}>
              {model.label}
            </option>
          ))}
        </SelectField>
      )}
      {dialog.currentValue !== null && (
        <p className={styles.current}>{t('current', { value: dialog.currentValue })}</p>
      )}
      <div className={styles.actions}>
        <Button variant="ghost" onClick={onClose}>
          {tCommon('cancel')}
        </Button>
        <Button variant="accent" disabled={!dialog.canInsert} onClick={dialog.insert}>
          {t('insert')}
        </Button>
      </div>
    </div>
  );
}

/** Picks a number from A2 (a price, a distance, the opening hours) to put in a sentence. */
export function ShopValueDialog({ open, onClose, onPick }: ShopValueDialogProps) {
  const t = useTranslations('content.editor.shopValue');
  return (
    <EditorDialog open={open} onClose={onClose} title={t('title')}>
      <ShopValueForm onClose={onClose} onPick={onPick} />
    </EditorDialog>
  );
}
