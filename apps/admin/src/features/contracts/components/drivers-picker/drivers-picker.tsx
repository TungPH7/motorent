import type { CustomerDetail } from '@motorent/contracts/customers';
import { Plus, UserCheck } from 'lucide-react';
import { useTranslations } from 'use-intl';
import { DriverForm } from '~/components/rental/driver-form/driver-form';
import { Button } from '~/components/ui/button/button';
import { CheckboxField } from '~/components/ui/checkbox-field/checkbox-field';
import styles from './drivers-picker.module.css';
import { useDriversPicker } from './use-drivers-picker';

export interface DriversPickerProps {
  customer: CustomerDetail;
  value: readonly string[];
  onChange: (ids: string[]) => void;
  error?: string | undefined;
}

/** Who will ride this bike: one or more of the guest's riders, or one added on the spot. */
export function DriversPicker({ customer, value, onChange, error }: DriversPickerProps) {
  const t = useTranslations();
  const picker = useDriversPicker(customer, value, onChange);
  return (
    <div className={styles.picker}>
      {customer.drivers.length === 0 ? (
        <p className={styles.hint}>{t('contracts.noDrivers')}</p>
      ) : (
        <fieldset className={styles.list} aria-describedby={error ? 'drivers-error' : undefined}>
          <legend className={styles.legend}>{t('contracts.driversHint')}</legend>
          {customer.drivers.map((driver) => (
            <CheckboxField
              key={driver.id}
              label={driver.fullName}
              detail={t(`drivers.licenseClasses.${driver.licenseClass}`)}
              checked={value.includes(driver.id)}
              onChange={() => picker.toggle(driver.id)}
            />
          ))}
        </fieldset>
      )}
      {error !== undefined && (
        <p id="drivers-error" role="alert" className={styles.error}>
          {error}
        </p>
      )}
      {picker.draft ? (
        <DriverForm customerId={customer.id} draft={picker.draft} onDone={picker.close} />
      ) : (
        <div className={styles.actions}>
          {picker.canAddSelf && (
            <Button variant="ghost" size="sm" onClick={picker.addSelf}>
              <UserCheck aria-hidden="true" className={styles.icon} />
              {t('drivers.selfDrive')}
            </Button>
          )}
          <Button variant="ghost" size="sm" onClick={picker.addDriver}>
            <Plus aria-hidden="true" className={styles.icon} />
            {t('drivers.add')}
          </Button>
        </div>
      )}
    </div>
  );
}
