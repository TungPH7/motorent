import {
  MINUTES_PER_DAY,
  MONTH_TIER_FROM_DAYS,
  rentalPrice,
  WEEK_TIER_FROM_DAYS,
  type RatePlan,
} from '@motorent/contracts/pricing';

/** The days a visitor can ask the price sign about, and where it starts. */
export const PRICE_DAYS_MIN = 1;
export const PRICE_DAYS_MAX = 90;
export const PRICE_DAYS_START = 4;
export const PRICE_DAY_PRESETS = [1, 3, 7, 14, 30] as const;

/** A price so high that contracts' `min` never picks it. */
export const NO_CEILING_VND = Number.MAX_SAFE_INTEGER;

/** The price a rental of that many days is charged from; 0 when the shop does not offer it. */
function chargedFromVnd(plan: RatePlan, days: number): number {
  if (days >= MONTH_TIER_FROM_DAYS) return plan.monthVnd;
  if (days >= WEEK_TIER_FROM_DAYS) return plan.weekVnd;
  return plan.dayVnd;
}

/**
 * The total for `days` whole days, by contracts' `rentalPrice`; null when those days are charged
 * from a plan the model does not offer (price 0). A longer plan that is not offered must not cap
 * the total at 0, so it is passed as no ceiling.
 */
export function totalForDays(plan: RatePlan, days: number): number | null {
  if (chargedFromVnd(plan, days) === 0) return null;
  const offered: RatePlan = {
    ...plan,
    weekVnd: plan.weekVnd || NO_CEILING_VND,
    monthVnd: plan.monthVnd || NO_CEILING_VND,
  };
  return rentalPrice(offered, days * MINUTES_PER_DAY).totalVnd;
}

/** A whole number of days the sign can show. */
export function clampDays(days: number): number {
  if (Number.isNaN(days)) return PRICE_DAYS_START;
  return Math.min(PRICE_DAYS_MAX, Math.max(PRICE_DAYS_MIN, Math.trunc(days)));
}
