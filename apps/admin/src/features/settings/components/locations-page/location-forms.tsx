import type { CreateLocationRequest, Location } from '@motorent/contracts/locations';
import type { UseFormReturn } from 'react-hook-form';
import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { TextField } from '~/components/ui/text-field/text-field';
import { useCreateLocationForm, useEditLocationForm } from '../../model/use-location-forms';
import styles from './locations-page.module.css';

function LocationFields({
  form,
}: {
  form: UseFormReturn<CreateLocationRequest, unknown, CreateLocationRequest>;
}) {
  const t = useTranslations('locations');
  const { errors } = form.formState;
  return (
    <>
      <TextField
        label={t('name')}
        autoComplete="off"
        error={errors.name?.message}
        {...form.register('name')}
      />
      <TextField
        label={t('address')}
        autoComplete="street-address"
        error={errors.address?.message}
        {...form.register('address')}
      />
    </>
  );
}

export function CreateLocationForm() {
  const t = useTranslations('locations');
  const { form, onSubmit, isSubmitting } = useCreateLocationForm();
  return (
    <form className={styles.form} onSubmit={(event) => void onSubmit(event)} noValidate>
      <LocationFields form={form} />
      <div className={styles.actions}>
        <Button variant="accent" type="submit" loading={isSubmitting}>
          {t('add')}
        </Button>
      </div>
    </form>
  );
}

export function EditLocationForm({ location, onDone }: { location: Location; onDone: () => void }) {
  const t = useTranslations('common');
  const { form, onSubmit, isSubmitting } = useEditLocationForm(location, onDone);
  return (
    <form className={styles.form} onSubmit={(event) => void onSubmit(event)} noValidate>
      <LocationFields form={form} />
      <div className={styles.actions}>
        <Button variant="ghost" onClick={onDone}>
          {t('cancel')}
        </Button>
        <Button variant="accent" type="submit" loading={isSubmitting}>
          {t('save')}
        </Button>
      </div>
    </form>
  );
}
