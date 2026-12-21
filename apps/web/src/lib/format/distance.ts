import { METERS_PER_KM } from '@motorent/contracts/delivery-fee';
import { localeSettings, type Locale } from '~/config/i18n';

/** A distance in meters, written in kilometres the way the page's language writes it. */
export function formatDistance(meters: number, locale: Locale): string {
  return new Intl.NumberFormat(localeSettings[locale].languageTag, {
    style: 'unit',
    unit: 'kilometer',
    unitDisplay: 'short',
    maximumFractionDigits: 1,
  }).format(meters / METERS_PER_KM);
}
