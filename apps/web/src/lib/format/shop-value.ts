import { METERS_PER_KM } from '@motorent/contracts/delivery-fee';
import type { ShopValue } from '@motorent/contracts/shop-values';
import { localeSettings, type Locale } from '~/config/i18n';
import { formatVnd } from './money';
import { formatOpeningHours } from './opening-hours';

/** What stands for a number that is gone (a retired model): no figure, never a stale one. */
export const NO_VALUE = '—';

/** The words a number needs, from the page's messages (each language orders them its own way). */
export interface ShopValueLabels {
  /** The word for a closed day. */
  closed: string;
  /** A distance in kilometres, as the delivery text writes it. */
  distance: (km: number) => string;
  /** A run of days: "Monday–Saturday". */
  dayRange: (from: string, to: string) => string;
  /** Days with their hours: "Monday–Saturday 7:30 AM – 9:00 PM". */
  hoursGroup: (days: string, hours: string) => string;
}

/**
 * The week's opening hours in one line that reads inside a sentence: days in a row with the same
 * hours are one group ("Monday–Saturday 7:30 AM – 9:00 PM and Sunday Closed"), the groups joined the
 * way the language joins a list.
 */
function openingHoursText(
  value: Extract<ShopValue, { type: 'OPENING_HOURS' }>,
  locale: Locale,
  labels: ShopValueLabels,
): string {
  const rows = formatOpeningHours(value.hours, locale, labels.closed);
  const groups: { from: string; to: string; text: string }[] = [];
  for (const row of rows) {
    const last = groups.at(-1);
    if (last && last.text === row.text) last.to = row.day;
    else groups.push({ from: row.day, to: row.day, text: row.text });
  }
  return new Intl.ListFormat(localeSettings[locale].languageTag, { type: 'conjunction' }).format(
    groups.map((group) =>
      labels.hoursGroup(
        group.from === group.to ? group.from : labels.dayRange(group.from, group.to),
        group.text,
      ),
    ),
  );
}

/**
 * A number of the shop as text in the page's language, to sit inside a sentence. A number that is
 * gone is a dash.
 */
export function shopValueText(
  value: ShopValue | null | undefined,
  locale: Locale,
  labels: ShopValueLabels,
): string {
  if (!value) return NO_VALUE;
  switch (value.type) {
    case 'VND':
      return formatVnd(value.amount, locale);
    case 'DISTANCE':
      return labels.distance(value.meters / METERS_PER_KM);
    case 'OPENING_HOURS':
      return openingHoursText(value, locale, labels);
  }
}
