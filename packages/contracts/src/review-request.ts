import type { CountryCode } from './countries.js';
import type { SiteLocale } from './locales.js';

/** Guests from these countries get the message in their language; everyone else in English. */
const LOCALE_BY_COUNTRY: Partial<Record<CountryCode, SiteLocale>> = {
  KR: 'ko',
  JP: 'ja',
  CN: 'zh',
  TW: 'zh',
  HK: 'zh',
  MO: 'zh',
  FR: 'fr',
  BE: 'fr',
  LU: 'fr',
  MC: 'fr',
  VN: 'vi',
};

export function guestLocale(nationality: CountryCode | null): SiteLocale {
  return (nationality && LOCALE_BY_COUNTRY[nationality]) ?? 'en';
}

/**
 * The message a guest receives (spec §6.3.3, item 7). It goes to the guest, not to A2's screens,
 * so all six languages live here rather than in A2's messages.
 */
const REVIEW_REQUEST: Record<SiteLocale, string> = {
  en: 'Hi {name}, thank you for riding with {shop}! If you enjoyed it, a short Google review would help us a lot: {link}',
  ko: '{name}님, {shop}을(를) 이용해 주셔서 감사합니다! 만족하셨다면 Google 리뷰를 남겨 주시면 큰 힘이 됩니다: {link}',
  fr: "Bonjour {name}, merci d'avoir roulé avec {shop} ! Si vous avez apprécié, un petit avis Google nous aiderait beaucoup : {link}",
  zh: '{name}，感谢您选择{shop}！如果您满意，请在 Google 上给我们留下评价，这对我们帮助很大：{link}',
  ja: '{name}様、{shop}をご利用いただきありがとうございました！よろしければ Google でレビューをお願いいたします：{link}',
  vi: 'Chào {name}, cảm ơn bạn đã thuê xe ở {shop}! Nếu bạn hài lòng, một đánh giá ngắn trên Google sẽ giúp tiệm rất nhiều: {link}',
};

export interface ReviewRequestValues {
  name: string;
  shop: string;
  link: string;
}

/** Fills the message in one pass, so a name holding `{link}` stays as typed. */
export function reviewRequestText(locale: SiteLocale, values: ReviewRequestValues): string {
  return REVIEW_REQUEST[locale].replace(
    /\{(name|shop|link)\}/g,
    (_, key: keyof ReviewRequestValues) => values[key],
  );
}
