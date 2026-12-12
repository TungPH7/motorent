import { PAYMENT_METHODS } from '@motorent/contracts/contracts';
import { Controller, useWatch } from 'react-hook-form';
import { useTranslations } from 'use-intl';
import { NumberField } from '~/components/ui/number-field/number-field';
import { SelectField } from '~/components/ui/select-field/select-field';
import { SwitchField } from '~/components/ui/switch-field/switch-field';
import { TextField } from '~/components/ui/text-field/text-field';
import type { PaymentMethodForm } from '../../model/payment-method-values';

/** Decimals of foreign cash (cents). */
const FOREIGN_DECIMALS = 2;

/** Cash or transfer, and foreign cash with its code and amount: as the payment dialog takes it. */
export function PaymentMethodFields({ form }: { form: PaymentMethodForm }) {
  const t = useTranslations('contracts');
  const foreignOn = useWatch({ control: form.control, name: 'foreignOn' });
  const { errors } = form.formState;
  return (
    <>
      <SelectField label={t('method')} {...form.register('method')}>
        {PAYMENT_METHODS.map((method) => (
          <option key={method} value={method}>
            {t(`methods.${method}`)}
          </option>
        ))}
      </SelectField>
      <SwitchField label={t('foreignOn')} {...form.register('foreignOn')} />
      {foreignOn && (
        <>
          <TextField
            label={t('foreignCurrency')}
            hint={t('foreignCurrencyHint')}
            autoComplete="off"
            maxLength={3}
            error={errors.foreignCurrency?.message}
            {...form.register('foreignCurrency')}
          />
          <Controller
            control={form.control}
            name="foreignAmount"
            render={({ field, fieldState }) => (
              <NumberField
                label={t('foreignAmount')}
                fractionDigits={FOREIGN_DECIMALS}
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
      )}
    </>
  );
}
