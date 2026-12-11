import { ROLES } from '@motorent/contracts/roles';
import type { UserSummary } from '@motorent/contracts/users';
import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { SelectField } from '~/components/ui/select-field/select-field';
import { SwitchField } from '~/components/ui/switch-field/switch-field';
import { TextField } from '~/components/ui/text-field/text-field';
import { useEditUserForm } from '../../model/use-user-form';
import styles from './user-form-page.module.css';

export function EditUserForm({ user }: { user: UserSummary }) {
  const t = useTranslations();
  const { form, onSubmit, isSubmitting } = useEditUserForm(user);
  const { errors } = form.formState;
  return (
    <form className={styles.form} onSubmit={(event) => void onSubmit(event)} noValidate>
      <TextField
        label={t('users.displayName')}
        autoComplete="off"
        error={errors.displayName?.message}
        {...form.register('displayName')}
      />
      <SelectField label={t('users.role')} error={errors.role?.message} {...form.register('role')}>
        {ROLES.map((role) => (
          <option key={role} value={role}>
            {t(`roles.${role}`)}
          </option>
        ))}
      </SelectField>
      <SwitchField
        label={t('users.isActive')}
        error={errors.isActive?.message ?? errors.root?.message}
        {...form.register('isActive')}
      />
      <div className={styles.actions}>
        <Button variant="accent" type="submit" loading={isSubmitting}>
          {t('common.save')}
        </Button>
      </div>
    </form>
  );
}
