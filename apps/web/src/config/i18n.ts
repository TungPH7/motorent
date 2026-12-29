import { SITE_LOCALES, type SiteLocale } from '@motorent/contracts/locales';

/** The one list of the site's languages (spec §6.6.2): routes, the language picker, hreflang. */
export const locales = SITE_LOCALES;
export type Locale = SiteLocale;
export const defaultLocale: Locale = 'en';
/** The shop's own language: prices in dong are written its way on every page. */
export const SHOP_LOCALE: Locale = 'vi';

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}

export interface LocaleSettings {
  /** BCP 47 tag for `<html lang>` and hreflang: paths say `zh`, the page says `zh-Hans` (§4.2). */
  languageTag: string;
  /**
   * The tag a day with its month's name is written by. The drawings are the source: every one
   * writes English dates the day first ("3 January", "28 December 2026"), as Britain does.
   */
  dateTag: string;
  /** Open Graph's `og:locale`. */
  ogLocale: string;
  /** The language's name in itself, for the language picker. */
  nativeName: string;
}

export const localeSettings: Record<Locale, LocaleSettings> = {
  en: { languageTag: 'en', dateTag: 'en-GB', ogLocale: 'en_US', nativeName: 'English' },
  ko: { languageTag: 'ko', dateTag: 'ko', ogLocale: 'ko_KR', nativeName: '한국어' },
  fr: { languageTag: 'fr', dateTag: 'fr', ogLocale: 'fr_FR', nativeName: 'Français' },
  zh: { languageTag: 'zh-Hans', dateTag: 'zh-Hans', ogLocale: 'zh_CN', nativeName: '简体中文' },
  ja: { languageTag: 'ja', dateTag: 'ja', ogLocale: 'ja_JP', nativeName: '日本語' },
  vi: { languageTag: 'vi', dateTag: 'vi', ogLocale: 'vi_VN', nativeName: 'Tiếng Việt' },
};

/** The language of a path ("/ko/x" → "ko"), English for anything else. */
export function localeOfPathname(pathname: string): Locale {
  const first = pathname.split('/')[1] ?? '';
  return isLocale(first) ? first : defaultLocale;
}
