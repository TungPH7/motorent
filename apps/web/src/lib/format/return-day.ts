import type { ModelAvailability } from '@motorent/contracts/availability';
import { SHOP_TIME_ZONE } from '@motorent/contracts/shop-time';
import { localeSettings, type Locale } from '~/config/i18n';

/** The day a rented bike is back, as a leaf of a wall calendar shows it. */
export interface ReturnDay {
  /** The number of the day alone: "3", also where a date is written "3日". */
  day: string;
  /** The month's name: "January", "1月". */
  month: string;
  /** Both, as the language writes a date: "3 January". */
  date: string;
}

/** The day a rented model is back, in the shop's time zone; null when it is not rented out, or overdue. */
export function returnDay(availability: ModelAvailability, locale: Locale): ReturnDay | null {
  if (availability.status !== 'BACK_ON' || availability.availableFrom === null) return null;
  const at = new Date(availability.availableFrom);
  const { languageTag } = localeSettings[locale];
  const format = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(languageTag, { ...options, timeZone: SHOP_TIME_ZONE });
  const day = format({ day: 'numeric' })
    .formatToParts(at)
    .find(({ type }) => type === 'day');
  return {
    day: day?.value ?? '',
    month: format({ month: 'long' }).format(at),
    date: format({ day: 'numeric', month: 'long' }).format(at),
  };
}
