import { BIKE_COLORS } from '@motorent/contracts/bike-colors';
import { PURCHASE_CONDITIONS, TECHNICAL_STATUSES, type Vehicle } from '@motorent/contracts/fleet';
import { Controller } from 'react-hook-form';
import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { Card } from '~/components/ui/card/card';
import { DateField } from '~/components/ui/date-field/date-field';
import { NumberField } from '~/components/ui/number-field/number-field';
import { SelectField } from '~/components/ui/select-field/select-field';
import { SwitchField } from '~/components/ui/switch-field/switch-field';
import { TextField } from '~/components/ui/text-field/text-field';
import { useVehicleForm, type VehicleFormChoices } from '../../model/use-vehicle-form';
import { MaintenanceSwitch } from '../maintenance-switch/maintenance-switch';
import styles from './vehicle-form-page.module.css';

/** An empty date input means "no date". */
const emptyAsNull = (value: string) => (value === '' ? null : value);

export interface VehicleFormProps {
  vehicle: Vehicle | undefined;
  choices: VehicleFormChoices;
}

export function VehicleForm({ vehicle, choices }: VehicleFormProps) {
  const t = useTranslations();
  const { form, onSubmit, isSubmitting } = useVehicleForm(vehicle, choices);
  const { errors } = form.formState;
  // One location in use: the vehicle goes there without asking (spec §6.3.1).
  const askLocation = choices.locations.length > 1;
  const label = (name: string, isActive: boolean) =>
    isActive ? name : t('fleet.retired', { name });
  return (
    <form className={styles.form} onSubmit={(event) => void onSubmit(event)} noValidate>
      <Card>
        <div className={styles.fields}>
          <TextField
            label={t('fleet.plate')}
            hint={t('fleet.plateHint')}
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            error={errors.plate?.message}
            {...form.register('plate')}
          />
          <SelectField
            label={t('fleet.bikeModel')}
            error={errors.bikeModelId?.message}
            {...form.register('bikeModelId')}
          >
            {choices.models.map((model) => (
              <option key={model.id} value={model.id}>
                {label(model.name, model.isActive)}
              </option>
            ))}
          </SelectField>
          {askLocation && (
            <SelectField
              label={t('fleet.location')}
              error={errors.locationId?.message}
              {...form.register('locationId')}
            >
              <option value="" disabled>
                {t('fleet.chooseLocation')}
              </option>
              {choices.locations.map((location) => (
                <option key={location.id} value={location.id}>
                  {label(location.name, location.isActive)}
                </option>
              ))}
            </SelectField>
          )}
          <SelectField
            label={t('fleet.color')}
            // The options are a closed list, so the one invalid value is the empty one.
            error={
              errors.color?.type === 'invalid_value'
                ? t('fleet.colorRequired')
                : errors.color?.message
            }
            {...form.register('color')}
          >
            <option value="" disabled>
              {t('fleet.chooseColor')}
            </option>
            {BIKE_COLORS.map((color) => (
              <option key={color} value={color}>
                {t(`fleet.colors.${color}`)}
              </option>
            ))}
          </SelectField>
          <Controller
            control={form.control}
            name="modelYear"
            render={({ field, fieldState }) => (
              <NumberField
                label={t('fleet.modelYear')}
                hint={t('fleet.modelYearHint')}
                grouping={false}
                name={field.name}
                ref={field.ref}
                onBlur={field.onBlur}
                value={field.value}
                onChange={field.onChange}
                error={fieldState.error?.message}
              />
            )}
          />
          <DateField
            label={t('fleet.purchasedOn')}
            error={errors.purchasedOn?.message}
            {...form.register('purchasedOn', { setValueAs: emptyAsNull })}
          />
          <SelectField
            label={t('fleet.purchaseCondition')}
            error={errors.purchaseCondition?.message}
            {...form.register('purchaseCondition')}
          >
            {PURCHASE_CONDITIONS.map((condition) => (
              <option key={condition} value={condition}>
                {t(`fleet.conditions.${condition}`)}
              </option>
            ))}
          </SelectField>
          <DateField
            label={t('fleet.warrantyUntil')}
            hint={t('fleet.warrantyHint')}
            error={errors.warrantyUntil?.message}
            {...form.register('warrantyUntil', { setValueAs: emptyAsNull })}
          />
          <Controller
            control={form.control}
            name="odometerKm"
            render={({ field, fieldState }) => (
              <NumberField
                label={t('fleet.odometerKm')}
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
          {/* A new vehicle may start in maintenance; afterwards the status has its own switch. */}
          {vehicle ? (
            <MaintenanceSwitch vehicle={vehicle} />
          ) : (
            <SelectField
              label={t('fleet.technicalStatus')}
              error={errors.technicalStatus?.message}
              {...form.register('technicalStatus')}
            >
              {TECHNICAL_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {t(`fleet.statuses.${status}`)}
                </option>
              ))}
            </SelectField>
          )}
          {vehicle && (
            <Controller
              control={form.control}
              name="isActive"
              render={({ field, fieldState }) => (
                <SwitchField
                  label={t('common.active')}
                  name={field.name}
                  ref={field.ref}
                  checked={field.value}
                  onBlur={field.onBlur}
                  onChange={(event) => field.onChange(event.target.checked)}
                  error={fieldState.error?.message}
                />
              )}
            />
          )}
        </div>
        {!askLocation && errors.locationId?.message !== undefined && (
          <p role="alert" className={styles.formError}>
            {errors.locationId.message}
          </p>
        )}
      </Card>
      <div className={styles.actions}>
        <Button variant="accent" type="submit" loading={isSubmitting}>
          {t('common.save')}
        </Button>
      </div>
    </form>
  );
}
