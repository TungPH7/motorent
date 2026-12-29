import type { RatePlan } from '@motorent/contracts/pricing';
import { PRICE_DAYS_MAX, PRICE_DAYS_MIN, totalForDays } from './price-days';

/** The fewest leaves a row of the sign has. */
export const LEAVES_MIN = 7;

/**
 * Leaves every row has, for the whole page, so that no sum of any model ever needs one more. Every
 * day is looked at, not only the last: a model without a month price has no total at 90 days.
 */
export function leafCount(plans: readonly RatePlan[]): number {
  let count = LEAVES_MIN;
  for (const plan of plans) {
    for (let days = PRICE_DAYS_MIN; days <= PRICE_DAYS_MAX; days += 1) {
      const total = totalForDays(plan, days);
      if (total !== null) count = Math.max(count, String(total).length);
    }
  }
  return count;
}

/** Right aligned digits, '' for a blank leaf. */
export function leaves(totalVnd: number, count: number): string[] {
  const digits = [...String(totalVnd)];
  const blanks = Array<string>(Math.max(0, count - digits.length)).fill('');
  return [...blanks, ...digits];
}
