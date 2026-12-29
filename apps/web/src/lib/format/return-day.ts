import type { ModelAvailability } from '@motorent/contracts/availability';
import { SHOP_TIME_ZONE, shopDateOf } from '@motorent/contracts/shop-time';
import { localeSettings, type Locale } from '~/config/i18n';

/** The day a rented bike is back, as a leaf of a wall calendar shows it. */
export interface ReturnDay {
  /** The number of the day alone: "3", also where a date is written "3日". */
  day: string;
  /** The month's name: "January", "1月". */
  month: string;
  /** The month's short name, for a small leaf: "Jan", "1月", "Tháng 1". */
  shortMonth: string;
  /** Both, as the language writes a date: "3 January". */
  date: string;
  /** The same with the month's short name, for a thin row: "3 Jan". */
  shortDate: string;
}

/**
 * The day a rented model is back, in the shop's time zone; null when it is not rented out, or
 * overdue. A day that has passed is an answer cached before midnight: today, as the words say
 * (availabilityView).
 */
export function returnDay(
  availability: ModelAvailability,
  locale: Locale,
  now: Date,
): ReturnDay | null {
  if (availability.status !== 'BACK_ON' || availability.availableFrom === null) return null;
  const today = shopDateOf(now);
  // Shop dates sort as text.
  const at = new Date(availability.availableFrom < today ? today : availability.availableFrom);
  const { dateTag } = localeSettings[locale];
  const format = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(dateTag, { ...options, timeZone: SHOP_TIME_ZONE });
  const day = format({ day: 'numeric' })
    .formatToParts(at)
    .find(({ type }) => type === 'day');
  return {
    day: day?.value ?? '',
    month: format({ month: 'long' }).format(at),
    shortMonth: format({ month: 'short' }).format(at),
    date: format({ day: 'numeric', month: 'long' }).format(at),
    shortDate: format({ day: 'numeric', month: 'short' }).format(at),
  };
}
