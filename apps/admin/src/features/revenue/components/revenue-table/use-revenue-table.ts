import type { RevenueResponse } from '@motorent/contracts/revenue';
import { SHOP_TIME_ZONE } from '@motorent/contracts/shop-time';
import { useFormatter } from 'use-intl';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';

/** Noon UTC: the same calendar day in Da Nang, so a day or a month label never slips. */
const NOON = 'T12:00:00.000Z';

/** The rows of the period table: each group's label and its amounts. */
export function useRevenueTable(revenue: RevenueResponse) {
  const t = useDynamicTranslations();
  const format = useFormatter();
  const labelOf = (period: string): string => {
    if (revenue.granularity === 'YEAR') return period;
    const date = new Date(`${revenue.granularity === 'DAY' ? period : `${period}-01`}${NOON}`);
    return revenue.granularity === 'DAY'
      ? format.dateTime(date, { day: '2-digit', month: '2-digit', timeZone: SHOP_TIME_ZONE })
      : format.dateTime(date, { month: '2-digit', year: 'numeric', timeZone: SHOP_TIME_ZONE });
  };
  return {
    rows: revenue.buckets.map((bucket) => ({
      period: bucket.period,
      label: labelOf(bucket.period),
      total: t('common.vnd', { amount: bucket.totalVnd }),
      cash: t('common.vnd', { amount: bucket.byMethod.CASH }),
      transfer: t('common.vnd', { amount: bucket.byMethod.TRANSFER }),
      deposit: t('common.vnd', { amount: bucket.byMethod.DEPOSIT }),
    })),
  };
}
