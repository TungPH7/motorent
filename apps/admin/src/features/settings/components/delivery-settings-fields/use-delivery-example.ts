import { deliveryFee, METERS_PER_KM } from '@motorent/contracts/delivery-fee';
import { deliveryRuleSchema } from '@motorent/contracts/settings';
import { useWatch } from 'react-hook-form';
import { useFormatter, useTranslations } from 'use-intl';
import type { ShopSettingsForm } from '../../model/use-shop-settings-form';

/** The sample distance of the example line: past the usual free distance, with a part km. */
export const DELIVERY_EXAMPLE_METERS = 3_400;

/** "3,4 km → 15.000 đ" for the rule being typed, or null while it is incomplete or invalid. */
export function useDeliveryExample(form: ShopSettingsForm): string | null {
  const t = useTranslations();
  const format = useFormatter();
  const delivery = useWatch({ control: form.control, name: 'delivery' });
  const rule = deliveryRuleSchema.safeParse(delivery);
  if (!rule.success) return null;
  return t('settings.deliveryExample', {
    distance: format.number(DELIVERY_EXAMPLE_METERS / METERS_PER_KM),
    fee: t('common.vnd', { amount: deliveryFee(rule.data, DELIVERY_EXAMPLE_METERS) }),
  });
}
