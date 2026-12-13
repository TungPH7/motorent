import { ESTIMATE_CURRENCY, type Rates } from '@motorent/contracts/public-site';
import { localeSettings, type Locale } from '~/config/i18n';

/** Older rates are not shown: an estimate should not drift far from today's price. */
export const RATES_MAX_DISPLAY_AGE_MS = 72 * 60 * 60 * 1000;

/** A price in dong, written the way the page's language writes money. */
export function formatVnd(vnd: number, locale: Locale): string {
  return new Intl.NumberFormat(localeSettings[locale].languageTag, {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(vnd);
}

/**
 * "≈ $6": the price in the currency of the page's language (§6.6.5), in whole units; null in
 * Vietnamese, without rates, or when the rates are more than 72 hours old.
 */
export function formatEstimate(
  vnd: number,
  locale: Locale,
  rates: Rates | null,
  now: Date,
): string | null {
  const currency = ESTIMATE_CURRENCY[locale];
  if (!currency || !rates) return null;
  if (now.getTime() - new Date(rates.fetchedAt).getTime() > RATES_MAX_DISPLAY_AGE_MS) return null;
  const amount = new Intl.NumberFormat(localeSettings[locale].languageTag, {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(vnd * rates.perVnd[currency]);
  return `≈ ${amount}`;
}
