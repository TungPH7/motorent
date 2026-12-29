import { ESTIMATE_CURRENCY } from '@motorent/contracts/estimate-currency';
import type { Rates } from '@motorent/contracts/public-site';
import { localeSettings, SHOP_LOCALE, type Locale } from '~/config/i18n';
import { writeEstimate, type EstimateFormat } from './estimate-text';

/** Older rates are not shown: an estimate should not drift far from today's price. */
export const RATES_MAX_DISPLAY_AGE_MS = 72 * 60 * 60 * 1000;

/**
 * How an estimate is written, where the page's own tag is not the one: English guests come from
 * many countries with a dollar of their own, so theirs reads "US$6", as international English does.
 */
const ESTIMATE_TAG: Partial<Record<Locale, string>> = { en: 'en-001' };

/**
 * A price in dong: "150.000 ₫" in every language, the way the shop writes it on its signs, its
 * receipts and the notes themselves (the approved design, 28/12).
 */
export function formatVnd(vnd: number): string {
  return new Intl.NumberFormat(localeSettings[SHOP_LOCALE].languageTag, {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(vnd);
}

/** The figures of a price in dong alone, "150.000", where the words around them name the currency. */
export function formatVndNumber(vnd: number): string {
  return new Intl.NumberFormat(localeSettings[SHOP_LOCALE].languageTag, {
    maximumFractionDigits: 0,
  }).format(vnd);
}

/**
 * What it takes to write estimates on a page: null in Vietnamese, without rates, or when the rates
 * are more than 72 hours old.
 */
export function estimateFormat(
  locale: Locale,
  rates: Rates | null,
  now: Date,
): EstimateFormat | null {
  const currency = ESTIMATE_CURRENCY[locale];
  if (!currency || !rates) return null;
  if (now.getTime() - new Date(rates.fetchedAt).getTime() > RATES_MAX_DISPLAY_AGE_MS) return null;
  return {
    languageTag: ESTIMATE_TAG[locale] ?? localeSettings[locale].languageTag,
    currency,
    perVnd: rates.perVnd[currency],
  };
}

/**
 * "≈ US$6": the price in the currency of the page's language (§6.6.5), in whole units; null when
 * the page shows no estimates (`estimateFormat`).
 */
export function formatEstimate(
  vnd: number,
  locale: Locale,
  rates: Rates | null,
  now: Date,
): string | null {
  const format = estimateFormat(locale, rates, now);
  return format && writeEstimate(vnd, format);
}
