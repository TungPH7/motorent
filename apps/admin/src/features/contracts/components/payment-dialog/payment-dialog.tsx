import { PAYMENT_CATEGORIES, PAYMENT_METHODS, type Contract } from '@motorent/contracts/contracts';
import { Controller } from 'react-hook-form';
import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { Dialog } from '~/components/ui/dialog/dialog';
import { MoneyField } from '~/components/ui/money-field/money-field';
import { NumberField } from '~/components/ui/number-field/number-field';
import { SelectField } from '~/components/ui/select-field/select-field';
import { SwitchField } from '~/components/ui/switch-field/switch-field';
import { TextField } from '~/components/ui/text-field/text-field';
import styles from './payment-dialog.module.css';
import { usePaymentDialog } from './use-payment-dialog';

const FOREIGN_DECIMALS = 2;

export interface PaymentDialogProps {
  contract: Contract;
  open: boolean;
  onClose: () => void;
}

export function PaymentDialog({ contract, open, onClose }: PaymentDialogProps) {
  const t = useTranslations();
  const { form, foreignOn, giveBack, onSubmit, isSubmitting } = usePaymentDialog(
    contract,
    open,
    onClose,
  );
  const { errors } = form.formState;
  return (
    <Dialog open={open} onClose={onClose} title={t('contracts.page.paymentTitle')}>
      <form className={styles.form} onSubmit={(event) => void onSubmit(event)} noValidate>
        <SelectField label={t('contracts.page.category')} {...form.register('category')}>
          {PAYMENT_CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {t(`contracts.categories.${category}`)}
            </option>
          ))}
        </SelectField>
        <SwitchField label={t('contracts.page.giveBack')} {...form.register('giveBack')} />
        {giveBack && <p className={styles.hint}>{t('contracts.page.giveBackHint')}</p>}
        <Controller
          control={form.control}
          name="amountVnd"
          render={({ field, fieldState }) => (
            <MoneyField
              label={t('contracts.page.amount')}
              name={field.name}
              ref={field.ref}
              onBlur={field.onBlur}
              value={field.value}
              onChange={field.onChange}
              error={fieldState.error?.message}
            />
          )}
        />
        <SelectField label={t('contracts.method')} {...form.register('method')}>
          {PAYMENT_METHODS.map((method) => (
            <option key={method} value={method}>
              {t(`contracts.methods.${method}`)}
            </option>
          ))}
        </SelectField>
        {!giveBack && (
          <SwitchField label={t('contracts.foreignOn')} {...form.register('foreignOn')} />
        )}
        {foreignOn && !giveBack && (
          <>
            <TextField
              label={t('contracts.foreignCurrency')}
              hint={t('contracts.foreignCurrencyHint')}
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
                  label={t('contracts.foreignAmount')}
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
        <TextField
          label={t('contracts.page.paymentNote')}
          hint={t('contracts.page.paymentNoteHint')}
          autoComplete="off"
          error={errors.note?.message}
          {...form.register('note')}
        />
        <div className={styles.actions}>
          <Button variant="ghost" type="button" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button variant="accent" type="submit" loading={isSubmitting}>
            {t('contracts.page.savePayment')}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
