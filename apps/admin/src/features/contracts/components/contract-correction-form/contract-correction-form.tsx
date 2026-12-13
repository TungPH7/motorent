import {
  FUEL_PERCENT_MAX,
  MAX_ITEMS_GIVEN,
  PAYMENT_METHODS,
  type Contract,
} from '@motorent/contracts/contracts';
import { Controller } from 'react-hook-form';
import { useTranslations } from 'use-intl';
import { energyLabelKey } from '~/lib/rental/energy-label';
import { Button } from '~/components/ui/button/button';
import { MoneyField } from '~/components/ui/money-field/money-field';
import { SelectField } from '~/components/ui/select-field/select-field';
import { NumberField } from '~/components/ui/number-field/number-field';
import { SliderField } from '~/components/ui/slider-field/slider-field';
import { SwitchField } from '~/components/ui/switch-field/switch-field';
import { TextField } from '~/components/ui/text-field/text-field';
import { FUEL_STEP_PERCENT } from '../../model/contract-form-values';
import { DriversPicker } from '../drivers-picker/drivers-picker';
import { RiderUndertaking } from '../rider-undertaking/rider-undertaking';
import styles from './contract-correction-form.module.css';
import { useContractCorrectionForm } from './use-contract-correction-form';

export interface ContractCorrectionFormProps {
  contract: Contract;
  onDone: () => void;
}

export function ContractCorrectionForm({ contract, onDone }: ContractCorrectionFormProps) {
  const t = useTranslations();
  const { form, customer, lacking, fuelText, onSubmit, isSubmitting } = useContractCorrectionForm(
    contract,
    onDone,
  );
  const { errors } = form.formState;
  return (
    <form className={styles.form} onSubmit={(event) => void onSubmit(event)} noValidate>
      <p className={styles.hint}>{t('contracts.page.correctHint')}</p>
      <TextField
        label={t('contracts.paperNumber')}
        autoComplete="off"
        error={errors.paperNumber?.message}
        {...form.register('paperNumber')}
      />
      {customer && (
        <Controller
          control={form.control}
          name="driverIds"
          render={({ field }) => (
            <DriversPicker
              customer={customer}
              value={field.value}
              onChange={field.onChange}
              error={errors.driverIds ? t('contracts.pickDrivers') : undefined}
            />
          )}
        />
      )}
      {lacking.length > 0 && (
        <RiderUndertaking
          lacking={lacking}
          needed={contract.vehicle.licenseClass}
          error={errors.unlicensedAcknowledged?.message}
          registration={form.register('unlicensedAcknowledged')}
        />
      )}
      <div className={styles.fields}>
        <Controller
          control={form.control}
          name="pickupOdometerKm"
          render={({ field, fieldState }) => (
            <NumberField
              label={t('contracts.odometer')}
              unit={t('fields.km')}
              name={field.name}
              ref={field.ref}
              onBlur={field.onBlur}
              value={field.value}
              onChange={field.onChange}
              error={fieldState.error?.message}
            />
          )}
        />
        <Controller
          control={form.control}
          name="fuelPercent"
          render={({ field }) => (
            <SliderField
              label={t(energyLabelKey(contract.vehicle.type))}
              name={field.name}
              ref={field.ref}
              onBlur={field.onBlur}
              value={field.value}
              onChange={field.onChange}
              min={0}
              max={FUEL_PERCENT_MAX}
              step={FUEL_STEP_PERCENT}
              valueText={fuelText}
            />
          )}
        />
        <Controller
          control={form.control}
          name="helmets"
          render={({ field, fieldState }) => (
            <NumberField
              label={t('contracts.helmets')}
              name={field.name}
              ref={field.ref}
              onBlur={field.onBlur}
              value={field.value}
              onChange={field.onChange}
              max={MAX_ITEMS_GIVEN}
              error={fieldState.error?.message}
            />
          )}
        />
        <Controller
          control={form.control}
          name="raincoats"
          render={({ field, fieldState }) => (
            <NumberField
              label={t('contracts.raincoats')}
              name={field.name}
              ref={field.ref}
              onBlur={field.onBlur}
              value={field.value}
              onChange={field.onChange}
              max={MAX_ITEMS_GIVEN}
              error={fieldState.error?.message}
            />
          )}
        />
      </div>
      <SwitchField label={t('contracts.registrationCopy')} {...form.register('registrationCopy')} />
      <h3 className={styles.subtitle}>{t('contracts.page.correctionMoney')}</h3>
      <div className={styles.fields}>
        <Controller
          control={form.control}
          name="paperRentVnd"
          render={({ field, fieldState }) => (
            <MoneyField
              label={t('contracts.paperRent')}
              name={field.name}
              ref={field.ref}
              onBlur={field.onBlur}
              value={field.value}
              onChange={field.onChange}
              error={fieldState.error?.message}
            />
          )}
        />
        {contract.delivery && (
          <Controller
            control={form.control}
            name="paperDeliveryFeeVnd"
            render={({ field, fieldState }) => (
              <MoneyField
                label={t('contracts.paperDeliveryFee')}
                name={field.name}
                ref={field.ref}
                onBlur={field.onBlur}
                value={field.value}
                onChange={field.onChange}
                error={fieldState.error?.message}
              />
            )}
          />
        )}
        <Controller
          control={form.control}
          name="depositVnd"
          render={({ field, fieldState }) => (
            <MoneyField
              label={t('contracts.deposit')}
              name={field.name}
              ref={field.ref}
              onBlur={field.onBlur}
              value={field.value}
              onChange={field.onChange}
              error={fieldState.error?.message}
            />
          )}
        />
        <SelectField label={t('contracts.depositMethod')} {...form.register('depositMethod')}>
          {PAYMENT_METHODS.map((method) => (
            <option key={method} value={method}>
              {t(`contracts.methods.${method}`)}
            </option>
          ))}
        </SelectField>
      </div>
      <TextField
        label={t('contracts.page.correctionReason')}
        autoComplete="off"
        error={errors.adjustmentReason?.message}
        {...form.register('adjustmentReason')}
      />
      <TextField
        label={t('contracts.note')}
        autoComplete="off"
        error={errors.note?.message}
        {...form.register('note')}
      />
      <div className={styles.actions}>
        <Button variant="ghost" type="button" onClick={onDone}>
          {t('common.cancel')}
        </Button>
        <Button variant="accent" type="submit" loading={isSubmitting}>
          {t('contracts.page.saveCorrection')}
        </Button>
      </div>
    </form>
  );
}
