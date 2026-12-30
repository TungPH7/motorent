import { SHOP_TIME_ZONE } from '@motorent/contracts/shop-time';
import { localeSettings, type Locale } from '~/config/i18n';

/**
 * A day in Da Nang as a postmark has it, on two lines: the year on its own ("2026"), the day and the
 * month together ("28 12"), all in the order the language writes them.
 */
export function postmarkDate(iso: string, locale: Locale): string[] {
  const parts = new Intl.DateTimeFormat(localeSettings[locale].dateTag, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: SHOP_TIME_ZONE,
  }).formatToParts(new Date(iso));
  const year = parts.findIndex(({ type }) => type === 'year');
  const dayAndMonth = parts.filter(({ type }) => type === 'day' || type === 'month');
  const isYearFirst = parts.findIndex((part) => part === dayAndMonth[0]) > year;
  const lines = [dayAndMonth.map(({ value }) => value).join(' '), parts[year]?.value ?? ''];
  return isYearFirst ? lines.reverse() : lines;
}
