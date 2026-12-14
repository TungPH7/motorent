import type { ModelAvailability } from '@motorent/contracts/availability';
import { SHOP_TIME_ZONE } from '@motorent/contracts/shop-time';
import { localeSettings, type Locale } from '~/config/i18n';

export type AvailabilityTone = 'available' | 'busy' | 'maintenance';
export type AvailabilityKey = 'availableToday' | 'backOn' | 'maintenance';

export interface AvailabilityView {
  tone: AvailabilityTone;
  /** The message under `bikes.status`. */
  key: AvailabilityKey;
  values: { date?: string };
}

/**
 * Today's status of a model in words (§6.4): always whether there is a bike today, and when a
 * rented one is back, as a weekday and date in the shop's time zone.
 */
export function availabilityView(
  availability: ModelAvailability,
  locale: Locale,
): AvailabilityView {
  switch (availability.status) {
    case 'AVAILABLE_TODAY':
      return { tone: 'available', key: 'availableToday', values: {} };
    case 'MAINTENANCE':
      return { tone: 'maintenance', key: 'maintenance', values: {} };
    case 'BACK_ON': {
      const date = availability.availableFrom
        ? new Intl.DateTimeFormat(localeSettings[locale].languageTag, {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            timeZone: SHOP_TIME_ZONE,
          }).format(new Date(availability.availableFrom))
        : undefined;
      // A rented model always has a date it is back; without one, say only that none is free.
      if (!date) return { tone: 'maintenance', key: 'maintenance', values: {} };
      return { tone: 'busy', key: 'backOn', values: { date } };
    }
  }
}
