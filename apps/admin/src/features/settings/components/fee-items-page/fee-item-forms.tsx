import type { FeeItem } from '@motorent/contracts/fee-items';
import { Controller, type UseFormReturn } from 'react-hook-form';
import type { CreateFeeItemRequest } from '@motorent/contracts/fee-items';
import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { MoneyField } from '~/components/ui/money-field/money-field';
import { TextField } from '~/components/ui/text-field/text-field';
import {
  useCreateFeeItemForm,
  useEditFeeItemForm,
  type FeeItemFormValues,
} from '../../model/use-fee-item-forms';
import styles from './fee-items-page.module.css';

function FeeItemFields({
  form,
}: {
  form: UseFormReturn<FeeItemFormValues, unknown, CreateFeeItemRequest>;
}) {
  const t = useTranslations('fees');
  return (
    <>
      <TextField
        label={t('name')}
        autoComplete="off"
        error={form.formState.errors.name?.message}
        {...form.register('name')}
      />
      <Controller
        control={form.control}
        name="amountVnd"
        render={({ field, fieldState }) => (
          <MoneyField
            label={t('amount')}
            name={field.name}
            ref={field.ref}
            onBlur={field.onBlur}
            value={field.value}
            onChange={field.onChange}
            error={fieldState.error?.message}
          />
        )}
      />
    </>
  );
}

export function CreateFeeItemForm() {
  const t = useTranslations('fees');
  const { form, onSubmit, isSubmitting } = useCreateFeeItemForm();
  return (
    <form className={styles.form} onSubmit={(event) => void onSubmit(event)} noValidate>
      <FeeItemFields form={form} />
      <div className={styles.actions}>
        <Button variant="accent" type="submit" loading={isSubmitting}>
          {t('add')}
        </Button>
      </div>
    </form>
  );
}

export function EditFeeItemForm({ item, onDone }: { item: FeeItem; onDone: () => void }) {
  const t = useTranslations('common');
  const { form, onSubmit, isSubmitting } = useEditFeeItemForm(item, onDone);
  return (
    <form className={styles.form} onSubmit={(event) => void onSubmit(event)} noValidate>
      <FeeItemFields form={form} />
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
