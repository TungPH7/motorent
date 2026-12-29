import {
  MONTH_TIER_FROM_DAYS,
  WEEK_TIER_FROM_DAYS,
  type RatePlan,
} from '@motorent/contracts/pricing';
import { PRICE_DAYS_MAX, totalForDays } from './price-days';

/** "6 days cost the same as 7". */
const WEEK_CAP_DAYS = 6;
/** "20 days cost the same as 30". */
const MONTH_CAP_DAYS = 20;

export type PriceNote =
  | { key: 'weekCap'; days: typeof WEEK_CAP_DAYS }
  | { key: 'monthCap'; days: typeof MONTH_CAP_DAYS }
  | { key: 'monthRate' }
  | { key: 'ask' }
  | null;

function costTheSame(plan: RatePlan, days: number, otherDays: number): boolean {
  const total = totalForDays(plan, days);
  return total !== null && total === totalForDays(plan, otherDays);
}

/**
 * The line beside the sign's title. It belongs to the range the chosen days fall in, and shows
 * only when it is true for every model on the page.
 */
export function priceNote(plans: readonly RatePlan[], days: number): PriceNote {
  if (plans.length === 0) return null;
  if (days >= PRICE_DAYS_MAX) return { key: 'ask' };
  if (days >= MONTH_TIER_FROM_DAYS) {
    return plans.every((plan) => plan.monthVnd > 0) ? { key: 'monthRate' } : null;
  }
  if (days >= WEEK_TIER_FROM_DAYS) {
    return plans.every((plan) => costTheSame(plan, MONTH_CAP_DAYS, MONTH_TIER_FROM_DAYS))
      ? { key: 'monthCap', days: MONTH_CAP_DAYS }
      : null;
  }
  return plans.every((plan) => costTheSame(plan, WEEK_CAP_DAYS, WEEK_TIER_FROM_DAYS))
    ? { key: 'weekCap', days: WEEK_CAP_DAYS }
    : null;
}
