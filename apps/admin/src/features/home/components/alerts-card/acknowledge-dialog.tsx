import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { Dialog } from '~/components/ui/dialog/dialog';
import { TextField } from '~/components/ui/text-field/text-field';
import styles from './alerts-card.module.css';
import { useAcknowledge } from './use-acknowledge';

export interface AcknowledgeDialogProps {
  subjectId: string;
  onClose: () => void;
}

/** The owner saw a km mismatch, and says why it is fine (§6.3.4). */
export function AcknowledgeDialog({ subjectId, onClose }: AcknowledgeDialogProps) {
  const t = useTranslations('home.alerts');
  const tc = useTranslations('common');
  const { form, onSubmit, isSubmitting } = useAcknowledge(subjectId, onClose);
  return (
    <Dialog open onClose={onClose} title={t('seenTitle')}>
      <form className={styles.form} onSubmit={(event) => void onSubmit(event)} noValidate>
        <TextField
          label={t('seenNote')}
          autoComplete="off"
          error={form.formState.errors.note?.message}
          {...form.register('note')}
        />
        <div className={styles.actions}>
          <Button variant="ghost" type="button" onClick={onClose}>
            {tc('cancel')}
          </Button>
          <Button variant="accent" type="submit" loading={isSubmitting}>
            {t('seenSave')}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
