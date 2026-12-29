import type { SiteLocale } from './locales.js';
import type { RateCurrency } from './public-site.js';

// Without zod: the public site writes estimates in the browser too.

/** Each language's estimate currency; Vietnamese shows VND alone. */
export const ESTIMATE_CURRENCY: Record<SiteLocale, RateCurrency | null> = {
  en: 'USD',
  fr: 'EUR',
  ko: 'KRW',
  ja: 'JPY',
  zh: 'CNY',
  vi: null,
};
