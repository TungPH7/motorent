import type { ShopValue } from '@motorent/contracts/shop-values';
import type { Locale } from '~/config/i18n';
import { formatDistance } from './distance';
import { formatVnd } from './money';
import { formatOpeningHours } from './opening-hours';

/** What stands for a number that is gone (a retired model): no figure, never a stale one. */
export const NO_VALUE = '—';

/**
 * A number of the shop as text in the page's language, one line per part: a price or a distance is
 * one line, the opening hours one per day. A number that is gone is a dash.
 */
export function shopValueLines(
  value: ShopValue | null | undefined,
  locale: Locale,
  closedLabel: string,
): string[] {
  if (!value) return [NO_VALUE];
  switch (value.type) {
    case 'VND':
      return [formatVnd(value.amount, locale)];
    case 'DISTANCE':
      return [formatDistance(value.meters, locale)];
    case 'OPENING_HOURS':
      return formatOpeningHours(value.hours, locale, closedLabel).map(
        (entry) => `${entry.day} ${entry.text}`,
      );
  }
}
