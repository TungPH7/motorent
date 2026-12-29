import type { ModelAvailability } from '@motorent/contracts/availability';
import type { Rates } from '@motorent/contracts/public-site';
import type { useTranslations } from 'next-intl';
import type { Locale } from '~/config/i18n';
import { availabilityView } from '~/lib/format/availability';
import { returnDay } from '~/lib/format/return-day';
import type { MaskBox } from '~/lib/photos/mask-box';

/** What hangs on the poster of a bike that cannot be rented today, when there is a day or a reason. */
export type PosterMark =
  | {
      kind: 'calendar';
      label: string;
      title: string;
      day: string;
      month: string;
      /** For the small leaf on a paint chip. */
      shortMonth: string;
    }
  | { kind: 'sign'; label: string };

/** What the views of a model's poster and of its bikes (unit-view.ts) are written with. */
export interface PosterContext {
  locale: Locale;
  rates: Rates | null;
  now: Date;
  /** Where the bike stands in each photo on show, by the photo's `src` (lib/photos/bike-box). */
  boxes: Readonly<Record<string, MaskBox | null>>;
  t: ReturnType<typeof useTranslations<'bikes'>>;
}

type WordsContext = Pick<PosterContext, 'locale' | 'now' | 't'>;

/** Null for a bike that is free today, and for an overdue one: nobody knows when it is back. */
export function posterMark(
  availability: ModelAvailability,
  { locale, now, t }: WordsContext,
): PosterMark | null {
  if (availability.status === 'MAINTENANCE') {
    return { kind: 'sign', label: t('status.maintenance') };
  }
  const back = returnDay(availability, locale, now);
  if (back === null) return null;
  return {
    kind: 'calendar',
    label: t('poster.backOn', { date: back.date }),
    title: t('poster.backOnTitle'),
    day: back.day,
    month: back.month,
    shortMonth: back.shortMonth,
  };
}

/** The status in a word or two: the day a bike is back is on the calendar, unless it is today. */
export function posterStatus(
  availability: ModelAvailability,
  { locale, now, t }: WordsContext,
): string {
  const { key } = availabilityView(availability, locale, now);
  if (key === 'backToday') return t('poster.backToday');
  return t(`status.${key === 'backOn' ? 'rentedOut' : key}`);
}
