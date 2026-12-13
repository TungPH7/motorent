import { SITE_LOCALES, type SiteLocale } from '@motorent/contracts/locales';

/** The one list of the site's languages (spec §6.6.2): routes, the language picker, hreflang. */
export const locales = SITE_LOCALES;
export type Locale = SiteLocale;
export const defaultLocale: Locale = 'en';

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}
