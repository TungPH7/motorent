import { PAYMENT_METHODS } from '@motorent/contracts/contracts';
import { useTranslations } from 'use-intl';
import { SelectField } from '~/components/ui/select-field/select-field';
import { asPaymentMethodForm } from '../../model/payment-method-values';
import type { ReturnFigures, ReturnForm } from '../../model/use-return-form';
import { PaymentMethodFields } from '../payment-method-fields/payment-method-fields';
import styles from './return-page.module.css';

/**
 * The settlement as the api will make it (§6.3.2): what is owed, what comes out of the deposit,
 * what the guest pays on top and how, what goes back to them and how.
 */
export function ReturnSummary({ form, figures }: { form: ReturnForm; figures: ReturnFigures }) {
  const t = useTranslations('contracts.return');
  const { settlement } = figures;
  return (
    <div className={styles.fields}>
      <ul className={styles.summary}>
        {figures.rentOwingVnd > 0 && <li>{t('rentOwing', { amount: figures.rentOwingVnd })}</li>}
        <li>{t('charges', { amount: figures.chargesVnd })}</li>
        <li>{t('deducted', { amount: settlement.deductedVnd })}</li>
        {settlement.guestPaysVnd > 0 && (
          <li className={styles.strong}>{t('guestPays', { amount: settlement.guestPaysVnd })}</li>
        )}
        <li>{t('depositRefund', { amount: settlement.depositRefundVnd })}</li>
        <li className={styles.strong}>
          {t('guestGetsBack', { amount: settlement.guestGetsBackVnd })}
        </li>
      </ul>
      {settlement.guestPaysVnd > 0 && <PaymentMethodFields form={asPaymentMethodForm(form)} />}
      {settlement.guestGetsBackVnd > 0 && (
        <SelectField label={t('depositRefundMethod')} {...form.register('depositRefundMethod')}>
          {PAYMENT_METHODS.map((method) => (
            <option key={method} value={method}>
              {t(`refundMethods.${method}`)}
            </option>
          ))}
        </SelectField>
      )}
    </div>
  );
}
