import { DOCUMENT_TYPES, type Customer } from '@motorent/contracts/customers';
import { Controller } from 'react-hook-form';
import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { Card } from '~/components/ui/card/card';
import { SelectField } from '~/components/ui/select-field/select-field';
import { SwitchField } from '~/components/ui/switch-field/switch-field';
import { TextField } from '~/components/ui/text-field/text-field';
import { countryOptions } from '~/lib/format/country-name';
import { useCustomerForm } from '../../model/use-customer-form';
import styles from './customer-form-page.module.css';

/** An empty select or text means "not known yet". */
const blankAsNull = (value: string | null) =>
  value === null || value.trim() === '' ? null : value;

export interface CustomerFormProps {
  customer: Customer | undefined;
}

export function CustomerForm({ customer }: CustomerFormProps) {
  const t = useTranslations();
  const { form, onSubmit, isSubmitting } = useCustomerForm(customer);
  const { errors } = form.formState;
  return (
    <form className={styles.form} onSubmit={(event) => void onSubmit(event)} noValidate>
      <Card title={t('customers.guest')}>
        <div className={styles.fields}>
          <TextField
            label={t('customers.fullName')}
            autoComplete="off"
            error={errors.fullName?.message}
            {...form.register('fullName')}
          />
          <TextField
            label={t('customers.phone')}
            hint={t('customers.phoneHint')}
            type="tel"
            autoComplete="off"
            error={errors.phone?.message}
            {...form.register('phone')}
          />
          <Controller
            control={form.control}
            name="phoneHasWhatsApp"
            render={({ field }) => (
              <SwitchField
                label={t('customers.phoneHasWhatsApp')}
                name={field.name}
                ref={field.ref}
                checked={field.value}
                onBlur={field.onBlur}
                onChange={(event) => field.onChange(event.target.checked)}
              />
            )}
          />
          <SelectField
            label={t('customers.nationality')}
            error={errors.nationality?.message}
            {...form.register('nationality', { setValueAs: blankAsNull })}
          >
            <option value="">{t('customers.unknown')}</option>
            {countryOptions().map((country) => (
              <option key={country.code} value={country.code}>
                {country.name}
              </option>
            ))}
          </SelectField>
          <SelectField
            label={t('customers.documentType')}
            error={errors.documentType?.message}
            {...form.register('documentType', { setValueAs: blankAsNull })}
          >
            <option value="">{t('customers.noDocument')}</option>
            {DOCUMENT_TYPES.map((type) => (
              <option key={type} value={type}>
                {t(`customers.documentTypes.${type}`)}
              </option>
            ))}
          </SelectField>
          <TextField
            label={t('customers.documentNumber')}
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            error={errors.documentNumber?.message}
            {...form.register('documentNumber', { setValueAs: blankAsNull })}
          />
          <TextField
            label={t('customers.hotel')}
            autoComplete="off"
            error={errors.hotel?.message}
            {...form.register('hotel')}
          />
          <TextField
            label={t('customers.emergencyContact')}
            hint={t('customers.emergencyContactHint')}
            autoComplete="off"
            error={errors.emergencyContact?.message}
            {...form.register('emergencyContact')}
          />
        </div>
      </Card>
      <div className={styles.actions}>
        <Button variant="accent" type="submit" loading={isSubmitting}>
          {t('common.save')}
        </Button>
      </div>
    </form>
  );
}
