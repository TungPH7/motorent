import {
  ISLAND_LANDMARKS,
  LICENSE_CLASSES,
  VEHICLE_TYPES,
  type BikeModel,
} from '@motorent/contracts/fleet';
import { Controller } from 'react-hook-form';
import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { Card } from '~/components/ui/card/card';
import { SelectField } from '~/components/ui/select-field/select-field';
import { SwitchField } from '~/components/ui/switch-field/switch-field';
import { TextField } from '~/components/ui/text-field/text-field';
import { PricePreview } from '../price-preview/price-preview';
import styles from './bike-model-form-page.module.css';
import { ModelNumberField } from './model-number-field';
import { useBikeModelFormView } from './use-bike-model-form-view';

/** The cards of ADM-FLEET02: details, specs (by kind), prices, and the price preview. */
export function BikeModelForm({ model }: { model: BikeModel | undefined }) {
  const t = useTranslations();
  const { form, onSubmit, isSubmitting, changeType, followName, specs, plan } =
    useBikeModelFormView(model);
  const { errors } = form.formState;
  const unit = (key: 'cc' | 'watt' | 'km' | 'kmh' | 'liter' | 'mm' | 'kg') => t(`fields.${key}`);
  return (
    <form className={styles.form} onSubmit={(event) => void onSubmit(event)} noValidate>
      <Card title={t('fleet.infoCard')}>
        <div className={styles.fields}>
          <TextField
            label={t('fleet.name')}
            autoComplete="off"
            error={errors.name?.message}
            {...form.register('name', {
              onChange: (event: { target: { value: string } }) => followName(event.target.value),
            })}
          />
          <TextField
            label={t('fleet.slug')}
            hint={t('fleet.slugHint')}
            autoComplete="off"
            spellCheck={false}
            error={errors.slug?.message}
            {...form.register('slug')}
          />
          <SelectField
            label={t('fleet.type')}
            error={errors.type?.message}
            {...form.register('type', {
              onChange: (event: { target: { value: string } }) => changeType(event.target.value),
            })}
          >
            {VEHICLE_TYPES.map((type) => (
              <option key={type} value={type}>
                {t(`fleet.types.${type}`)}
              </option>
            ))}
          </SelectField>
          <SelectField
            label={t('fleet.licenseClass')}
            error={errors.licenseClass?.message}
            {...form.register('licenseClass')}
          >
            {LICENSE_CLASSES.map((licenseClass) => (
              <option key={licenseClass} value={licenseClass}>
                {t(`fleet.licenseClasses.${licenseClass}`)}
              </option>
            ))}
          </SelectField>
          <SelectField
            label={t('fleet.islandLandmark')}
            error={errors.islandLandmark?.message}
            {...form.register('islandLandmark', {
              // The empty option is "none", which the api takes as null.
              setValueAs: (value: string | null) => (value === '' ? null : value),
            })}
          >
            <option value="">{t('fleet.noLandmark')}</option>
            {ISLAND_LANDMARKS.map((landmark) => (
              <option key={landmark} value={landmark}>
                {t(`fleet.landmarks.${landmark}`)}
              </option>
            ))}
          </SelectField>
          {model && (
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
      </Card>
      <Card title={t('fleet.specsCard')}>
        <p className={styles.hint}>{t('fleet.specsHint')}</p>
        <div className={styles.fields}>
          {specs.engineCc && (
            <ModelNumberField
              form={form}
              name="engineCc"
              label={t('fleet.engineCc')}
              unit={unit('cc')}
            />
          )}
          {specs.motorWatts && (
            <ModelNumberField
              form={form}
              name="motorWatts"
              label={t('fleet.motorWatts')}
              unit={unit('watt')}
            />
          )}
          {specs.rangeKm && (
            <ModelNumberField
              form={form}
              name="rangeKm"
              label={t('fleet.rangeKm')}
              unit={unit('km')}
            />
          )}
          <ModelNumberField
            form={form}
            name="topSpeedKmh"
            label={t('fleet.topSpeedKmh')}
            unit={unit('kmh')}
          />
          <ModelNumberField
            form={form}
            name="storageLiters"
            label={t('fleet.storageLiters')}
            unit={unit('liter')}
          />
          <ModelNumberField
            form={form}
            name="seatHeightMm"
            label={t('fleet.seatHeightMm')}
            unit={unit('mm')}
          />
          <ModelNumberField
            form={form}
            name="weightKg"
            label={t('fleet.weightKg')}
            unit={unit('kg')}
          />
        </div>
      </Card>
      <Card title={t('fleet.pricesCard')}>
        <p className={styles.hint}>{t('fleet.pricesHint')}</p>
        <div className={styles.fields}>
          <ModelNumberField form={form} name="dayVnd" label={t('fleet.dayVnd')} money />
          <ModelNumberField form={form} name="weekVnd" label={t('fleet.weekVnd')} money />
          <ModelNumberField form={form} name="monthVnd" label={t('fleet.monthVnd')} money />
          <ModelNumberField form={form} name="hourVnd" label={t('fleet.hourVnd')} money />
          <ModelNumberField form={form} name="depositVnd" label={t('fleet.depositVnd')} money />
        </div>
      </Card>
      <Card title={t('fleet.previewCard')}>
        <PricePreview plan={plan} />
      </Card>
      <div className={styles.actions}>
        <Button variant="accent" type="submit" loading={isSubmitting}>
          {t('common.save')}
        </Button>
      </div>
    </form>
  );
}
