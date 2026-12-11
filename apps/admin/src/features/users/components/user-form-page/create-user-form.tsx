import { ROLES } from '@motorent/contracts/roles';
import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { SelectField } from '~/components/ui/select-field/select-field';
import { TextField } from '~/components/ui/text-field/text-field';
import { useCreateUserForm } from '../../model/use-user-form';
import styles from './user-form-page.module.css';

export function CreateUserForm() {
  const t = useTranslations();
  const { form, onSubmit, isSubmitting } = useCreateUserForm();
  const { errors } = form.formState;
  return (
    <form className={styles.form} onSubmit={(event) => void onSubmit(event)} noValidate>
      <TextField
        label={t('users.username')}
        autoComplete="off"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        error={errors.username?.message}
        {...form.register('username')}
      />
      <TextField
        label={t('users.displayName')}
        autoComplete="off"
        error={errors.displayName?.message}
        {...form.register('displayName')}
      />
      <TextField
        label={t('users.password')}
        type="password"
        autoComplete="new-password"
        hint={t('users.passwordHint')}
        error={errors.password?.message}
        {...form.register('password')}
      />
      <SelectField label={t('users.role')} error={errors.role?.message} {...form.register('role')}>
        {ROLES.map((role) => (
          <option key={role} value={role}>
            {t(`roles.${role}`)}
          </option>
        ))}
      </SelectField>
      <div className={styles.actions}>
        <Button variant="accent" type="submit" loading={isSubmitting}>
          {t('common.save')}
        </Button>
      </div>
    </form>
  );
}
