import type { ModelAvailability } from '@motorent/contracts/availability';
import { SHOP_TIME_ZONE, shopDateOf } from '@motorent/contracts/shop-time';
import { localeSettings, type Locale } from '~/config/i18n';

export type AvailabilityTone = 'available' | 'busy' | 'maintenance';
export type AvailabilityKey =
  'availableToday' | 'backOn' | 'backToday' | 'rentedOut' | 'maintenance';

export interface AvailabilityView {
  tone: AvailabilityTone;
  /** The message under `bikes.status`. */
  key: AvailabilityKey;
  values: { date?: string };
}

/**
 * Today's status of a model in words (§6.4): always whether there is a bike today, and when a
 * rented one is back: today, on a weekday and date in the shop's time zone, or, for one a guest has
 * kept past the agreed time, on no day at all.
 */
export function availabilityView(
  availability: ModelAvailability,
  locale: Locale,
  now: Date,
): AvailabilityView {
  switch (availability.status) {
    case 'AVAILABLE_TODAY':
      return { tone: 'available', key: 'availableToday', values: {} };
    case 'MAINTENANCE':
      return { tone: 'maintenance', key: 'maintenance', values: {} };
    case 'BACK_ON': {
      const { availableFrom } = availability;
      if (availableFrom === null) return { tone: 'busy', key: 'rentedOut', values: {} };
      // Shop dates sort as text. One that has passed is an answer cached before midnight.
      if (availableFrom <= shopDateOf(now)) return { tone: 'busy', key: 'backToday', values: {} };
      const date = new Intl.DateTimeFormat(localeSettings[locale].languageTag, {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        timeZone: SHOP_TIME_ZONE,
      }).format(new Date(availableFrom));
      return { tone: 'busy', key: 'backOn', values: { date } };
    }
  }
}
