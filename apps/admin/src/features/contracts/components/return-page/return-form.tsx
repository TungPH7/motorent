import { FUEL_PERCENT_MAX, MAX_ITEMS_GIVEN, type Contract } from '@motorent/contracts/contracts';
import type { FeeItem } from '@motorent/contracts/fee-items';
import type { FleetResponse } from '@motorent/contracts/fleet';
import type { PhotoKind } from '@motorent/contracts/photos';
import type { ShopSettings } from '@motorent/contracts/settings';
import { Controller } from 'react-hook-form';
import { useTranslations } from 'use-intl';
import { DeliveryFields } from '~/components/rental/delivery-fields/delivery-fields';
import { Button } from '~/components/ui/button/button';
import { Card } from '~/components/ui/card/card';
import { DateTimeField } from '~/components/ui/date-time-field/date-time-field';
import { MoneyField } from '~/components/ui/money-field/money-field';
import { NumberField } from '~/components/ui/number-field/number-field';
import { SliderField } from '~/components/ui/slider-field/slider-field';
import { SwitchField } from '~/components/ui/switch-field/switch-field';
import { TextField } from '~/components/ui/text-field/text-field';
import { asRentalForm } from '~/lib/rental/rental-form';
import { FUEL_STEP_PERCENT } from '../../model/contract-form-values';
import { useReturnForm } from '../../model/use-return-form';
import { PhotoChecklist } from '../photo-checklist/photo-checklist';
import { FeeLines } from './fee-lines';
import styles from './return-page.module.css';
import { ReturnSummary } from './return-summary';

export interface ReturnFormProps {
  contract: Contract;
  fleet: FleetResponse;
  settings: ShopSettings;
  feeTable: readonly FeeItem[];
  missingPhotoKinds: readonly PhotoKind[];
}

/** The return record in the paper's order (part 3), its photos, and the settlement it makes. */
export function ReturnForm(props: ReturnFormProps) {
  const t = useTranslations();
  const back = useReturnForm(props.contract, props.fleet, props.settings, props.feeTable);
  const { form, figures, short } = back;
  const { errors } = form.formState;
  return (
    <form className={styles.form} onSubmit={(event) => void back.onSubmit(event)} noValidate>
      <Card title={t('contracts.return.timeCard')}>
        <Controller
          control={form.control}
          name="returnedAt"
          render={({ field, fieldState }) => (
            <DateTimeField
              label={t('contracts.return.returnedAt')}
              name={field.name}
              ref={field.ref}
              onBlur={field.onBlur}
              value={field.value}
              onChange={field.onChange}
              error={fieldState.error?.message}
            />
          )}
        />
      </Card>

      <Card title={t('contracts.return.bikeCard')}>
        <div className={styles.fields}>
          <Controller
            control={form.control}
            name="odometerKm"
            render={({ field, fieldState }) => (
              <NumberField
                label={t('contracts.return.odometer')}
                hint={t('contracts.return.odometerHint', {
                  km: props.contract.handoverOdometerKm,
                })}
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
                label={t(back.electric ? 'contracts.battery' : 'contracts.fuel')}
                name={field.name}
                ref={field.ref}
                onBlur={field.onBlur}
                value={field.value}
                onChange={field.onChange}
                min={0}
                max={FUEL_PERCENT_MAX}
                step={FUEL_STEP_PERCENT}
                valueText={back.shown.fuelText}
              />
            )}
          />
        </div>
      </Card>

      <Card title={t('contracts.return.itemsCard')}>
        <div className={styles.fields}>
          {(['helmets', 'raincoats'] as const).map((name) => (
            <Controller
              key={name}
              control={form.control}
              name={name}
              render={({ field, fieldState }) => (
                <NumberField
                  label={t(`contracts.${name}`)}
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
          ))}
          <SwitchField
            label={t('contracts.registrationCopy')}
            {...form.register('registrationCopy')}
          />
          {(short.helmets > 0 || short.raincoats > 0 || short.registrationCopy) && (
            <ul className={styles.short}>
              {short.helmets > 0 && (
                <li>{t('contracts.return.helmetsShort', { count: short.helmets })}</li>
              )}
              {short.raincoats > 0 && (
                <li>{t('contracts.return.raincoatsShort', { count: short.raincoats })}</li>
              )}
              {short.registrationCopy && <li>{t('contracts.return.registrationShort')}</li>}
              <li className={styles.muted}>{t('contracts.return.itemsShortHint')}</li>
            </ul>
          )}
        </div>
      </Card>

      <Card title={t('contracts.return.conditionCard')}>
        <div className={styles.fields}>
          <TextField
            label={t('contracts.return.condition')}
            autoComplete="off"
            error={errors.condition?.message}
            {...form.register('condition')}
          />
          <PhotoChecklist
            ownerType="RETURN"
            ownerId={props.contract.id}
            missingKinds={props.missingPhotoKinds}
          />
        </div>
      </Card>

      <Card title={t('contracts.return.pickupCard')}>
        <div className={styles.fields}>
          <DeliveryFields form={asRentalForm(form)} locationId={back.locationId} purpose="pickup" />
          {back.shown.deliveryOn && (
            <>
              <p className={styles.listed}>
                {t('contracts.return.listedPickup', { amount: figures.listedPickupFeeVnd })}
              </p>
              <Controller
                control={form.control}
                name="paperPickupFeeVnd"
                render={({ field, fieldState }) => (
                  <MoneyField
                    label={t('contracts.return.paperPickup')}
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
        </div>
      </Card>

      <Card title={t('contracts.return.lateCard')}>
        <div className={styles.fields}>
          <p className={styles.listed}>
            {t('contracts.return.listedLate', { amount: figures.listedLateFeeVnd })}
          </p>
          <p className={styles.muted}>
            {figures.lateMinutes === 0
              ? t('contracts.return.onTime')
              : back.lateHours > 1 || figures.listedLateFeeVnd > 0
                ? t('contracts.return.lateHours', { hours: back.lateHours })
                : t('contracts.return.lateFree', { minutes: figures.lateMinutes })}
          </p>
          <Controller
            control={form.control}
            name="paperLateFeeVnd"
            render={({ field, fieldState }) => (
              <MoneyField
                label={t('contracts.return.paperLate')}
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

      <Card title={t('contracts.return.feesCard')}>
        <FeeLines form={form} feeTable={back.feeTable} />
      </Card>

      <Card title={t('contracts.return.refundCard')}>
        <div className={styles.fields}>
          <SwitchField label={t('contracts.return.refundOn')} {...form.register('refundOn')} />
          {back.shown.refundOn && (
            <>
              <Controller
                control={form.control}
                name="refundVnd"
                render={({ field, fieldState }) => (
                  <MoneyField
                    label={t('contracts.return.refundAmount')}
                    name={field.name}
                    ref={field.ref}
                    onBlur={field.onBlur}
                    value={field.value}
                    onChange={field.onChange}
                    error={fieldState.error?.message}
                  />
                )}
              />
              <TextField
                label={t('contracts.return.refundReason')}
                autoComplete="off"
                error={errors.refundReason?.message}
                {...form.register('refundReason')}
              />
            </>
          )}
        </div>
      </Card>

      {back.differs && (
        <Card title={t('contracts.return.reason')}>
          <TextField
            label={t('contracts.return.reason')}
            autoComplete="off"
            error={errors.adjustmentReason?.message}
            {...form.register('adjustmentReason')}
          />
        </Card>
      )}

      <Card title={t('contracts.return.summaryCard')}>
        <ReturnSummary form={form} figures={figures} />
      </Card>

      <Card title={t('contracts.noteCard')}>
        <TextField
          label={t('contracts.return.note')}
          autoComplete="off"
          error={errors.note?.message}
          {...form.register('note')}
        />
      </Card>

      <div className={styles.actions}>
        <Button variant="accent" type="submit" loading={back.isSubmitting}>
          {t('contracts.return.submit')}
        </Button>
      </div>
    </form>
  );
}
