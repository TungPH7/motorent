import { MessageCircle, UserPlus } from 'lucide-react';
import { Controller } from 'react-hook-form';
import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { SwitchField } from '~/components/ui/switch-field/switch-field';
import { TextField } from '~/components/ui/text-field/text-field';
import type { HoldCustomerChoice } from '../../model/hold-form-values';
import styles from './customer-picker.module.css';
import { useCustomerPicker } from './use-customer-picker';

export interface CustomerPickerProps {
  value: HoldCustomerChoice | null;
  onChange: (customer: HoldCustomerChoice | null) => void;
  error?: string | undefined;
}

/** The guest of the hold: searched by name, phone or document, or added on the spot. */
export function CustomerPicker({ value, onChange, error }: CustomerPickerProps) {
  const t = useTranslations();
  const picker = useCustomerPicker(onChange);
  const { errors } = picker.newCustomer.formState;

  if (value) {
    return (
      <div className={styles.chosen}>
        <div className={styles.who}>
          <span className={styles.name}>{value.fullName}</span>
          <span className={styles.phone}>{value.phone}</span>
        </div>
        <Button variant="ghost" size="sm" type="button" onClick={() => onChange(null)}>
          {t('holds.changeCustomer')}
        </Button>
      </div>
    );
  }

  return (
    <div className={styles.picker}>
      <TextField
        type="search"
        label={t('holds.findCustomer')}
        hint={t('customers.searchHint')}
        autoComplete="off"
        spellCheck={false}
        value={picker.q}
        onChange={(event) => picker.setQ(event.target.value)}
        error={error}
      />
      {picker.results && picker.results.length > 0 && (
        <ul className={styles.results} aria-label={t('holds.searchResults')}>
          {picker.results.map((customer) => (
            <li key={customer.id}>
              <button type="button" className={styles.result} onClick={() => picker.pick(customer)}>
                <span className={styles.name}>{customer.fullName}</span>
                <span className={styles.phone}>
                  {customer.phone}
                  {customer.phoneHasWhatsApp && (
                    <MessageCircle
                      aria-label={t('customers.whatsapp')}
                      className={styles.icon}
                      role="img"
                    />
                  )}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {picker.noMatch && <p className={styles.muted}>{t('customers.noMatch')}</p>}
      {picker.adding ? (
        <fieldset className={styles.newCustomer}>
          <legend className={styles.legend}>{t('holds.newCustomer')}</legend>
          <TextField
            label={t('customers.fullName')}
            autoComplete="off"
            error={errors.fullName?.message}
            {...picker.newCustomer.register('fullName')}
            onKeyDown={picker.onNewCustomerKeyDown}
          />
          <TextField
            label={t('customers.phone')}
            hint={t('customers.phoneHint')}
            type="tel"
            autoComplete="off"
            error={errors.phone?.message}
            {...picker.newCustomer.register('phone')}
            onKeyDown={picker.onNewCustomerKeyDown}
          />
          <Controller
            control={picker.newCustomer.control}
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
          <p className={styles.muted}>{t('holds.newCustomerHint')}</p>
          <div className={styles.actions}>
            <Button variant="ghost" type="button" onClick={picker.stopAdding}>
              {t('common.cancel')}
            </Button>
            <Button
              variant="accent"
              type="button"
              loading={picker.isSaving}
              onClick={picker.saveNewCustomer}
            >
              {t('holds.saveCustomer')}
            </Button>
          </div>
        </fieldset>
      ) : (
        <div>
          <Button variant="ghost" type="button" onClick={picker.startAdding}>
            <UserPlus aria-hidden="true" className={styles.icon} />
            {t('holds.newCustomer')}
          </Button>
        </div>
      )}
    </div>
  );
}
