import type { Contract } from '@motorent/contracts/contracts';
import type { FleetResponse } from '@motorent/contracts/fleet';
import { Controller } from 'react-hook-form';
import { useTranslations } from 'use-intl';
import { ConflictWarning } from '~/components/rental/conflict-warning/conflict-warning';
import { Button } from '~/components/ui/button/button';
import { Card } from '~/components/ui/card/card';
import { DateTimeField } from '~/components/ui/date-time-field/date-time-field';
import { MoneyField } from '~/components/ui/money-field/money-field';
import { TextField } from '~/components/ui/text-field/text-field';
import { asPaymentMethodForm } from '../../model/payment-method-values';
import { useExtensionForm } from '../../model/use-extension-form';
import { PaymentMethodFields } from '../payment-method-fields/payment-method-fields';
import styles from './extension-page.module.css';

export interface ExtensionFormProps {
  contract: Contract;
  fleet: FleetResponse;
  /** The return time now, as shown. */
  currentReturn: string;
}

/** The addendum in the paper's order: the times, the extra rent, what is taken now, a note. */
export function ExtensionForm({ contract, fleet, currentReturn }: ExtensionFormProps) {
  const t = useTranslations();
  const extension = useExtensionForm(contract, fleet);
  const { form } = extension;
  const { errors } = form.formState;
  return (
    <form className={styles.form} onSubmit={(event) => void extension.onSubmit(event)} noValidate>
      <Card title={t('contracts.extend.timesCard')}>
        <div className={styles.fields}>
          <p className={styles.current}>
            {t('contracts.extend.currentReturn', { time: currentReturn })}
          </p>
          <Controller
            control={form.control}
            name="newReturnAt"
            render={({ field, fieldState }) => (
              <DateTimeField
                label={t('contracts.extend.newReturnAt')}
                name={field.name}
                ref={field.ref}
                onBlur={field.onBlur}
                value={field.value}
                onChange={field.onChange}
                error={fieldState.error?.message}
              />
            )}
          />
        </div>
      </Card>

      <Card title={t('contracts.extend.moneyCard')}>
        <div className={styles.fields}>
          <p className={styles.listed}>
            {extension.quote === null
              ? t('contracts.extend.listedNeedsTime')
              : t('contracts.extend.listedExtra', { amount: extension.quote.listedExtraVnd })}
          </p>
          <Controller
            control={form.control}
            name="paperExtraVnd"
            render={({ field, fieldState }) => (
              <MoneyField
                label={t('contracts.extend.paperExtra')}
                name={field.name}
                ref={field.ref}
                onBlur={field.onBlur}
                value={field.value}
                onChange={field.onChange}
                error={fieldState.error?.message}
              />
            )}
          />
          {extension.differs && (
            <TextField
              label={t('contracts.extend.reason')}
              autoComplete="off"
              error={errors.adjustmentReason?.message}
              {...form.register('adjustmentReason')}
            />
          )}
          <Controller
            control={form.control}
            name="rentVnd"
            render={({ field, fieldState }) => (
              <MoneyField
                label={t('contracts.extend.rentNow')}
                hint={t('contracts.extend.rentNowHint')}
                name={field.name}
                ref={field.ref}
                onBlur={field.onBlur}
                value={field.value}
                onChange={field.onChange}
                error={fieldState.error?.message}
              />
            )}
          />
          <PaymentMethodFields form={asPaymentMethodForm(form)} />
        </div>
      </Card>

      <Card title={t('contracts.noteCard')}>
        <TextField
          label={t('contracts.extend.note')}
          autoComplete="off"
          error={errors.note?.message}
          {...form.register('note')}
        />
      </Card>

      {extension.clash && (
        <ConflictWarning
          conflicts={extension.clash.conflicts}
          onHoldAnyway={() => void extension.saveAnyway()}
          onRevise={extension.revise}
          busy={extension.isSubmitting}
          confirmLabel={t('contracts.extend.saveAnyway')}
        />
      )}
      <div className={styles.actions}>
        <Button variant="accent" type="submit" loading={extension.isSubmitting}>
          {t('contracts.extend.submit')}
        </Button>
      </div>
    </form>
  );
}
