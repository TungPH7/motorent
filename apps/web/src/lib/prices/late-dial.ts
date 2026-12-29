import {
  HOURS_PER_DAY,
  lateFee,
  MINUTES_PER_HOUR,
  type RatePlan,
} from '@motorent/contracts/pricing';
import { NO_CEILING_VND, totalForDays } from './price-days';

/** The dial's example: a bike brought back 2 h 20 min late. */
export const LATE_EXAMPLE_MINUTES = 2 * MINUTES_PER_HOUR + 20;
/** The hours the example starts, each of them charged. */
export const LATE_EXAMPLE_HOURS = Math.ceil(LATE_EXAMPLE_MINUTES / MINUTES_PER_HOUR);

export interface LateDial {
  /** The most a late day costs: one day of the plan the rental is charged at. */
  dayVnd: number;
  /**
   * The last started hour still charged by the hour: from the next one the fee stays at `dayVnd`.
   * 24 when a whole day of hours never reaches it.
   */
  paidUntilHour: number;
  /** The fee actually due for the example's lateness. */
  exampleVnd: number;
  /** True when the example's hours would cost more than `dayVnd`, so one day is charged. */
  capped: boolean;
}

/**
 * The late-return dial for a rental of `days` days, every fee by contracts' `lateFee`; null when
 * the model has no hour price or no total for those days.
 */
export function lateDial(plan: RatePlan, days: number): LateDial | null {
  if (plan.hourVnd === 0 || totalForDays(plan, days) === null) return null;
  // One hour at an hour price no day reaches costs exactly the cap: one day of the plan.
  const dayVnd = lateFee({ ...plan, hourVnd: NO_CEILING_VND }, days, MINUTES_PER_HOUR);
  let paidUntilHour = 0;
  while (
    paidUntilHour < HOURS_PER_DAY &&
    lateFee(plan, days, (paidUntilHour + 1) * MINUTES_PER_HOUR) < dayVnd
  ) {
    paidUntilHour += 1;
  }
  return {
    dayVnd,
    paidUntilHour,
    exampleVnd: lateFee(plan, days, LATE_EXAMPLE_MINUTES),
    capped: LATE_EXAMPLE_HOURS * plan.hourVnd > dayVnd,
  };
}
