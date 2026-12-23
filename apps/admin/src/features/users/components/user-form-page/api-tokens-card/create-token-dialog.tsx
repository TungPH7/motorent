import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { Dialog } from '~/components/ui/dialog/dialog';
import { TextField } from '~/components/ui/text-field/text-field';
import styles from './api-tokens-card.module.css';
import { useCreateTokenDialog } from './use-create-token-dialog';

export interface CreateTokenDialogProps {
  userId: string;
  onClose: () => void;
}

/** Asks for a name, then shows the new token once. */
export function CreateTokenDialog({ userId, onClose }: CreateTokenDialogProps) {
  const t = useTranslations('users.apiTokens');
  const { form, onSubmit, isSubmitting, secret, copy } = useCreateTokenDialog(userId);
  return (
    <Dialog
      open
      onClose={onClose}
      dismissible={secret === null}
      title={secret === null ? t('createTitle') : t('createdTitle')}
    >
      {secret === null ? (
        <form className={styles.form} onSubmit={(event) => void onSubmit(event)} noValidate>
          <TextField
            label={t('name')}
            placeholder={t('namePlaceholder')}
            autoComplete="off"
            error={form.formState.errors.name?.message}
            {...form.register('name')}
          />
          <div className={styles.actions}>
            <Button variant="ghost" type="button" onClick={onClose}>
              {t('cancel')}
            </Button>
            <Button variant="accent" type="submit" loading={isSubmitting}>
              {t('create')}
            </Button>
          </div>
        </form>
      ) : (
        <div className={styles.form}>
          <p className={styles.body}>{t('onceNote')}</p>
          <code className={styles.secret}>{secret}</code>
          <div className={styles.actions}>
            <Button variant="ghost" type="button" onClick={() => void copy()}>
              {t('copy')}
            </Button>
            <Button variant="accent" type="button" onClick={onClose}>
              {t('close')}
            </Button>
          </div>
        </div>
      )}
    </Dialog>
  );
}
