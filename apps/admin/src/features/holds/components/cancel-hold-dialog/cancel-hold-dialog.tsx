import type { Hold } from '@motorent/contracts/holds';
import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { Dialog } from '~/components/ui/dialog/dialog';
import { TextField } from '~/components/ui/text-field/text-field';
import styles from './cancel-hold-dialog.module.css';
import { useCancelHold } from './use-cancel-hold';

export interface CancelHoldDialogProps {
  hold: Hold;
  open: boolean;
  onClose: () => void;
}

export function CancelHoldDialog({ hold, open, onClose }: CancelHoldDialogProps) {
  const t = useTranslations('holds');
  const { form, onSubmit, isSubmitting } = useCancelHold(hold);
  return (
    <Dialog open={open} onClose={onClose} title={t('cancelTitle')}>
      <form className={styles.form} onSubmit={(event) => void onSubmit(event)} noValidate>
        <p className={styles.body}>{t('cancelBody', { name: hold.customer.fullName })}</p>
        <TextField
          label={t('cancelReason')}
          hint={t('cancelReasonHint')}
          autoComplete="off"
          error={form.formState.errors.reason?.message}
          {...form.register('reason')}
        />
        <div className={styles.actions}>
          <Button variant="ghost" type="button" onClick={onClose}>
            {t('keepHold')}
          </Button>
          <Button variant="danger" type="submit" loading={isSubmitting}>
            {t('confirmCancel')}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
