import { METERS_PER_KM } from '@motorent/contracts/delivery-fee';
import { MAX_FREE_DELIVERY_METERS } from '@motorent/contracts/settings';
import { Controller } from 'react-hook-form';
import { useTranslations } from 'use-intl';
import { Card } from '~/components/ui/card/card';
import { MoneyField } from '~/components/ui/money-field/money-field';
import { NumberField } from '~/components/ui/number-field/number-field';
import type { ShopSettingsForm } from '../../model/use-shop-settings-form';
import styles from './delivery-settings-fields.module.css';
import { useDeliveryExample } from './use-delivery-example';

/** Decimals of the free distance, typed in km and stored in metres. */
const FREE_DISTANCE_KM_DECIMALS = 1;

/** Delivery fee rule: free within a distance, then a fee per km (spec §6.3.2). */
export function DeliverySettingsFields({ form }: { form: ShopSettingsForm }) {
  const t = useTranslations();
  const example = useDeliveryExample(form);
  return (
    <Card title={t('settings.deliveryCard')}>
      <div className={styles.fields}>
        <Controller
          control={form.control}
          name="delivery.freeDistanceMeters"
          render={({ field, fieldState }) => (
            <NumberField
              label={t('settings.freeDistance')}
              unit={t('fields.km')}
              fractionDigits={FREE_DISTANCE_KM_DECIMALS}
              name={field.name}
              ref={field.ref}
              onBlur={field.onBlur}
              value={field.value === null ? null : field.value / METERS_PER_KM}
              onChange={(km) => field.onChange(km === null ? null : Math.round(km * METERS_PER_KM))}
              error={
                fieldState.error?.type === 'too_big'
                  ? t('settings.freeDistanceMax', { max: MAX_FREE_DELIVERY_METERS / METERS_PER_KM })
                  : fieldState.error?.message
              }
            />
          )}
        />
        <Controller
          control={form.control}
          name="delivery.feePerKmVnd"
          render={({ field, fieldState }) => (
            <MoneyField
              label={t('settings.feePerKm')}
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
      <p className={styles.rule}>{t('settings.deliveryRule')}</p>
      {example !== null && <p className={styles.example}>{example}</p>}
    </Card>
  );
}
