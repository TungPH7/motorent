import { assertWholeNumber } from './numbers.js';
import { roundToThousand } from './rounding.js';

/** The four prices of a bike model, in whole VND (spec §6.3.2). */
export interface RatePlan {
  dayVnd: number;
  weekVnd: number;
  monthVnd: number;
  hourVnd: number;
}

export type PriceTier = 'DAY' | 'WEEK' | 'MONTH';

export const MINUTES_PER_HOUR = 60;
export const HOURS_PER_DAY = 24;
export const MINUTES_PER_DAY = MINUTES_PER_HOUR * HOURS_PER_DAY;
export const WEEK_TIER_FROM_DAYS = 7;
export const MONTH_TIER_FROM_DAYS = 30;
/** Longest rental priced in one go; anything longer is a programming error. */
export const MAX_RENTAL_DAYS = 366;

export interface RentalPrice {
  /** Whole 24-hour days from pick-up. */
  days: number;
  /** Started hours after the whole days (0–23). */
  extraHours: number;
  tier: PriceTier;
  totalVnd: number;
  /** True when the next tier's price capped the total. */
  capped: boolean;
}

/** The tier's price for one day as a fraction (rate ÷ denominator), and the cap of the tier. */
interface TierRate {
  rate: number;
  denominator: number;
  capVnd: number | null;
}

function tierFor(days: number): PriceTier {
  if (days >= MONTH_TIER_FROM_DAYS) return 'MONTH';
  if (days >= WEEK_TIER_FROM_DAYS) return 'WEEK';
  return 'DAY';
}

function tierRate(plan: RatePlan, tier: PriceTier): TierRate {
  switch (tier) {
    case 'DAY':
      // The schema keeps month ≥ week; the min keeps a longer rental from costing less for any plan.
      return { rate: plan.dayVnd, denominator: 1, capVnd: Math.min(plan.weekVnd, plan.monthVnd) };
    case 'WEEK':
      return { rate: plan.weekVnd, denominator: WEEK_TIER_FROM_DAYS, capVnd: plan.monthVnd };
    case 'MONTH':
      return { rate: plan.monthVnd, denominator: MONTH_TIER_FROM_DAYS, capVnd: null };
  }
}

/**
 * Price of a rental of `durationMinutes` (spec §6.3.2): every day at the rate of the tier the whole
 * days fall in, started hours at the hour price up to one tier day, never more than the next tier's
 * price, rounded to 1,000 đ. A longer rental never costs less.
 */
export function rentalPrice(plan: RatePlan, durationMinutes: number): RentalPrice {
  assertWholeNumber('durationMinutes', durationMinutes, MAX_RENTAL_DAYS * MINUTES_PER_DAY);
  let days = Math.floor(durationMinutes / MINUTES_PER_DAY);
  let extraHours = Math.ceil((durationMinutes - days * MINUTES_PER_DAY) / MINUTES_PER_HOUR);
  if (extraHours === HOURS_PER_DAY) {
    days += 1;
    extraHours = 0;
  }
  const tier = tierFor(days);
  const { rate, denominator, capVnd } = tierRate(plan, tier);
  const uncapped = days * rate + Math.min(extraHours * plan.hourVnd * denominator, rate);
  const cap = capVnd === null ? Number.POSITIVE_INFINITY : capVnd * denominator;
  const capped = uncapped > cap;
  return {
    days,
    extraHours,
    tier,
    totalVnd: roundToThousand(capped ? cap : uncapped, denominator),
    capped,
  };
}

/**
 * Fee for returning `lateMinutes` late on a rental of `rentalDays` (spec §6.3.2): free under an hour,
 * then started hours at the hour price, each late day at most one day at the rental's tier rate.
 */
export function lateFee(plan: RatePlan, rentalDays: number, lateMinutes: number): number {
  assertWholeNumber('rentalDays', rentalDays, MAX_RENTAL_DAYS);
  assertWholeNumber('lateMinutes', lateMinutes, MAX_RENTAL_DAYS * MINUTES_PER_DAY);
  if (lateMinutes < MINUTES_PER_HOUR) return 0;
  const hours = Math.ceil(lateMinutes / MINUTES_PER_HOUR);
  const { rate, denominator } = tierRate(plan, tierFor(rentalDays));
  const perHour = plan.hourVnd * denominator;
  const fullDays = Math.floor(hours / HOURS_PER_DAY);
  const restHours = hours - fullDays * HOURS_PER_DAY;
  const total =
    fullDays * Math.min(HOURS_PER_DAY * perHour, rate) + Math.min(restHours * perHour, rate);
  return roundToThousand(total, denominator);
}
