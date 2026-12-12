import { FUEL_PERCENT_MAX, type Contract } from '@motorent/contracts/contracts';
import type { FleetResponse } from '@motorent/contracts/fleet';
import { Controller } from 'react-hook-form';
import { useTranslations } from 'use-intl';
import { ConflictWarning } from '~/components/rental/conflict-warning/conflict-warning';
import { Button } from '~/components/ui/button/button';
import { Card } from '~/components/ui/card/card';
import { DateTimeField } from '~/components/ui/date-time-field/date-time-field';
import { NumberField } from '~/components/ui/number-field/number-field';
import { SelectField } from '~/components/ui/select-field/select-field';
import { SliderField } from '~/components/ui/slider-field/slider-field';
import { SwitchField } from '~/components/ui/switch-field/switch-field';
import { TextField } from '~/components/ui/text-field/text-field';
import { FUEL_STEP_PERCENT } from '../../model/contract-form-values';
import { useSwapForm } from '../../model/use-swap-form';
import { RiderUndertaking } from '../rider-undertaking/rider-undertaking';
import styles from './swap-page.module.css';

export interface SwapFormProps {
  contract: Contract;
  fleet: FleetResponse;
}

/** The addendum in the paper's order: the new bike and the time, both bikes' km and fuel, why. */
export function SwapForm({ contract, fleet }: SwapFormProps) {
  const t = useTranslations();
  const swap = useSwapForm(contract, fleet);
  const { form } = swap;
  const { errors } = form.formState;
  return (
    <form className={styles.form} onSubmit={(event) => void swap.onSubmit(event)} noValidate>
      <Card title={t('contracts.swap.bikeCard')}>
        <div className={styles.fields}>
          <SelectField
            label={t('contracts.swap.toVehicle')}
            error={errors.toVehicleId?.message}
            {...form.register('toVehicleId')}
          >
            <option value="">{t('contracts.swap.chooseVehicle')}</option>
            {swap.vehicles.map((vehicle) => (
              <option key={vehicle.id} value={vehicle.id}>
                {vehicle.label}
              </option>
            ))}
          </SelectField>
          <Controller
            control={form.control}
            name="swappedAt"
            render={({ field, fieldState }) => (
              <DateTimeField
                label={t('contracts.swap.swappedAt')}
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

      <Card title={t('contracts.swap.oldCard', { plate: contract.vehicle.plate })}>
        <div className={styles.fields}>
          <Controller
            control={form.control}
            name="fromOdometerKm"
            render={({ field, fieldState }) => (
              <NumberField
                label={t('contracts.swap.fromOdometer')}
                hint={t('contracts.swap.fromOdometerHint', { km: contract.handoverOdometerKm })}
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
            name="fromFuelPercent"
            render={({ field }) => (
              <SliderField
                label={swap.oldFuelLabel}
                name={field.name}
                ref={field.ref}
                onBlur={field.onBlur}
                value={field.value}
                onChange={field.onChange}
                min={0}
                max={FUEL_PERCENT_MAX}
                step={FUEL_STEP_PERCENT}
                valueText={swap.fuelText.from}
              />
            )}
          />
        </div>
      </Card>

      <Card title={t('contracts.swap.newCard')}>
        <div className={styles.fields}>
          <Controller
            control={form.control}
            name="toOdometerKm"
            render={({ field, fieldState }) => (
              <NumberField
                label={t('contracts.swap.toOdometer')}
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
            name="toFuelPercent"
            render={({ field }) => (
              <SliderField
                label={swap.newFuelLabel}
                name={field.name}
                ref={field.ref}
                onBlur={field.onBlur}
                value={field.value}
                onChange={field.onChange}
                min={0}
                max={FUEL_PERCENT_MAX}
                step={FUEL_STEP_PERCENT}
                valueText={swap.fuelText.to}
              />
            )}
          />
        </div>
      </Card>

      <Card title={t('contracts.swap.reasonCard')}>
        <div className={styles.fields}>
          <TextField
            label={t('contracts.swap.reason')}
            autoComplete="off"
            error={errors.reason?.message}
            {...form.register('reason')}
          />
          <SwitchField
            label={t('contracts.swap.maintenance')}
            {...form.register('sendOldToMaintenance')}
          />
        </div>
      </Card>

      {swap.lacking.length > 0 && swap.newModel && (
        <Card title={t('contracts.undertakingCard')}>
          <RiderUndertaking
            lacking={swap.lacking}
            needed={swap.newModel.licenseClass}
            error={errors.unlicensedAcknowledged?.message}
            registration={form.register('unlicensedAcknowledged')}
          />
        </Card>
      )}

      {swap.clash && (
        <ConflictWarning
          conflicts={swap.clash.conflicts}
          onHoldAnyway={() => void swap.saveAnyway()}
          onRevise={swap.revise}
          busy={swap.isSubmitting}
          confirmLabel={t('contracts.swap.saveAnyway')}
        />
      )}
      <div className={styles.actions}>
        <Button variant="accent" type="submit" loading={swap.isSubmitting}>
          {t('contracts.swap.submit')}
        </Button>
      </div>
    </form>
  );
}
