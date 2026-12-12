import type { Contract } from '@motorent/contracts/contracts';
import { METERS_PER_KM } from '@motorent/contracts/delivery-fee';
import { useFormatter } from 'use-intl';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { SHORT_DATE_TIME } from '~/lib/format/date-time-formats';

type ContractReturn = NonNullable<Contract['return']>;

/** The words of a return record. */
export function useReturnCard() {
  const t = useDynamicTranslations();
  const format = useFormatter();
  return {
    at: (iso: string) => format.dateTime(new Date(iso), SHORT_DATE_TIME),
    fuel: (record: ContractReturn) => t(`contracts.fuelLevels.${record.fuelPercent}`),
    items: (record: ContractReturn) =>
      t('contracts.page.items', {
        helmets: record.itemsBack.helmets,
        raincoats: record.itemsBack.raincoats,
        copy: record.itemsBack.registrationCopy ? 'yes' : 'no',
      }),
    pickup: (record: ContractReturn) =>
      record.pickup === null
        ? null
        : t('contracts.page.deliveryTo', {
            address: record.pickup.address,
            km: record.pickup.distanceMeters / METERS_PER_KM,
          }),
    refund: (record: ContractReturn) =>
      t('contracts.page.depositRefunded', {
        amount: record.depositRefundVnd,
        method: t(`contracts.return.refundMethods.${record.depositRefundMethod}`),
      }),
  };
}
