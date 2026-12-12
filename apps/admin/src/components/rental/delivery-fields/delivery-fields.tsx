import { MAX_DELIVERY_METERS, METERS_PER_KM } from '@motorent/contracts/delivery-fee';
import { Route } from 'lucide-react';
import { Controller } from 'react-hook-form';
import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { NumberField } from '~/components/ui/number-field/number-field';
import { SwitchField } from '~/components/ui/switch-field/switch-field';
import { TextField } from '~/components/ui/text-field/text-field';
import type { RentalForm } from '~/lib/rental/rental-form';
import styles from './delivery-fields.module.css';
import { DISTANCE_KM_DECIMALS, useDeliveryFields } from './use-delivery-fields';

export interface DeliveryFieldsProps {
  form: RentalForm;
  /** The location of the vehicle chosen: where the delivery starts. */
  locationId: string | null;
  /** A delivery to the guest, or the shop fetching the bike back at the return; same fee rule. */
  purpose?: 'delivery' | 'pickup';
}

export function DeliveryFields({ form, locationId, purpose = 'delivery' }: DeliveryFieldsProps) {
  const t = useTranslations();
  const pickup = purpose === 'pickup';
  const delivery = useDeliveryFields(form, locationId);
  const { errors } = form.formState;
  return (
    <div className={styles.fields}>
      <Controller
        control={form.control}
        name="deliveryOn"
        render={({ field }) => (
          <SwitchField
            label={pickup ? t('delivery.pickup.on') : t('holds.deliveryOn')}
            name={field.name}
            ref={field.ref}
            checked={field.value}
            onBlur={field.onBlur}
            onChange={(event) => field.onChange(event.target.checked)}
          />
        )}
      />
      {delivery.deliveryOn && (
        <>
          <TextField
            label={pickup ? t('delivery.pickup.address') : t('holds.address')}
            autoComplete="off"
            error={errors.delivery?.address?.message}
            {...form.register('delivery.address', { onChange: delivery.forgetEstimate })}
          />
          <div className={styles.estimate}>
            <Button
              variant="ghost"
              type="button"
              disabled={!delivery.canEstimate}
              loading={delivery.isEstimating}
              onClick={delivery.estimate}
            >
              <Route aria-hidden="true" className={styles.icon} />
              {t('holds.estimate')}
            </Button>
            {!delivery.canEstimate && <p className={styles.hint}>{t('holds.estimateNeeds')}</p>}
            {delivery.estimateError !== null && (
              <p role="alert" className={styles.error}>
                {delivery.estimateError}
              </p>
            )}
            {errors.delivery?.estimateId?.message !== undefined && (
              <p role="alert" className={styles.error}>
                {errors.delivery.estimateId.message}
              </p>
            )}
          </div>
          <Controller
            control={form.control}
            name="delivery.distanceMeters"
            render={({ field, fieldState }) => (
              <NumberField
                label={t('holds.distance')}
                unit={t('fields.km')}
                fractionDigits={DISTANCE_KM_DECIMALS}
                name={field.name}
                ref={field.ref}
                onBlur={field.onBlur}
                value={field.value === null ? null : field.value / METERS_PER_KM}
                onChange={(km) =>
                  field.onChange(km === null ? null : Math.round(km * METERS_PER_KM))
                }
                hint={delivery.manualNote ?? undefined}
                error={
                  fieldState.error?.type === 'too_big'
                    ? t('holds.distanceMax', { max: MAX_DELIVERY_METERS / METERS_PER_KM })
                    : fieldState.error?.message
                }
              />
            )}
          />
        </>
      )}
    </div>
  );
}
