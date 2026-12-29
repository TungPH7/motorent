import { MONTH_TIER_FROM_DAYS, WEEK_TIER_FROM_DAYS } from '@motorent/contracts/pricing';

/** The plan a rental is charged at (contracts' PriceTier), by the days it lasts. */
export const PRICE_TIERS = ['day', 'week', 'month'] as const;
export type PriceTierKey = (typeof PRICE_TIERS)[number];

/** A number of days in each tier. */
export const TIER_SAMPLE_DAYS: Readonly<Record<PriceTierKey, number>> = {
  day: 1,
  week: WEEK_TIER_FROM_DAYS,
  month: MONTH_TIER_FROM_DAYS,
};

export function priceTier(days: number): PriceTierKey {
  if (days >= MONTH_TIER_FROM_DAYS) return 'month';
  return days >= WEEK_TIER_FROM_DAYS ? 'week' : 'day';
}
