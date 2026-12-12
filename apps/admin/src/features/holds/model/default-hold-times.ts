import type { OpeningHours } from '@motorent/contracts/settings';
import { DEFAULT_OPENS_AT } from '~/lib/settings/default-opening-hours';
import { addShopDays, fromShopInput, shopDate, shopWeekday } from '~/lib/time/shop-time';

const SHOP_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
/** A new hold lasts a day until staff change the return time. */
const DEFAULT_HOLD_DAYS = 1;

const isShopDate = (value: string | null): value is string =>
  value !== null && SHOP_DATE_PATTERN.test(value) && fromShopInput(`${value}T00:00`) !== null;

/**
 * Times of a new hold: from the opening time of `date` (picked on the calendar) or of tomorrow on
 * the shop's clock, for one day. A day the shop is closed keeps its opening time: staff move it.
 */
export function defaultHoldTimes(
  openingHours: OpeningHours | null,
  date: string | null,
  now: Date,
): { pickupAt: string; returnAt: string } {
  const day = isShopDate(date) ? date : shopDate(addShopDays(now, 1));
  const opensAt =
    openingHours?.find((hours) => hours.day === shopWeekday(day))?.opensAt ?? DEFAULT_OPENS_AT;
  const pickupAt = fromShopInput(`${day}T${opensAt}`) ?? now.toISOString();
  return {
    pickupAt,
    returnAt: addShopDays(new Date(pickupAt), DEFAULT_HOLD_DAYS).toISOString(),
  };
}
