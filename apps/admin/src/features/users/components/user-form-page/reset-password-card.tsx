import type { UserSummary } from '@motorent/contracts/users';
import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { Card } from '~/components/ui/card/card';
import { TextField } from '~/components/ui/text-field/text-field';
import { useResetPasswordForm } from '../../model/use-reset-password-form';
import styles from './user-form-page.module.css';

export function ResetPasswordCard({ user }: { user: UserSummary }) {
  const t = useTranslations('users');
  const { form, onSubmit, isSubmitting } = useResetPasswordForm(user);
  return (
    <Card title={t('resetPasswordTitle', { name: user.displayName })}>
      <form className={styles.form} onSubmit={(event) => void onSubmit(event)} noValidate>
        <TextField
          label={t('newPassword')}
          type="password"
          autoComplete="new-password"
          hint={t('resetHint')}
          error={form.formState.errors.password?.message}
          {...form.register('password')}
        />
        <div className={styles.actions}>
          <Button variant="danger" type="submit" loading={isSubmitting}>
            {t('resetPassword')}
          </Button>
        </div>
      </form>
    </Card>
  );
}
