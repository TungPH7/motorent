import type { PublicBikeModel, Rates } from '@motorent/contracts/public-site';
import type { useTranslations } from 'next-intl';
import type { Locale } from '~/config/i18n';
import { ROUTES } from '~/config/routes';
import { bikeFacts } from '~/lib/bikes/bike-facts';
import { posterOrder, type PosterPalette } from '~/lib/bikes/poster-order';
import { shortName } from '~/lib/bikes/short-name';
import { availabilityView } from '~/lib/format/availability';
import { formatEstimate, formatVnd } from '~/lib/format/money';
import { returnDay } from '~/lib/format/return-day';
import type { MaskBox } from '~/lib/photos/mask-box';
import { modelPhotos, type ModelPhoto } from '~/lib/photos/model-photos';

/** What hangs on the poster of a bike that cannot be rented today, when there is a day or a reason. */
export type PosterMark =
  | { kind: 'calendar'; label: string; title: string; day: string; month: string }
  | { kind: 'sign'; label: string };

/** Everything a poster shows, already in the page's language. */
export interface PosterView {
  slug: string;
  href: string;
  name: string;
  /** The giant word behind the bike. */
  word: string;
  palette: PosterPalette;
  status: string;
  /** The bike cannot be rented today: its poster fades. */
  gone: boolean;
  /** Null for a bike that is free today, and for an overdue one: nobody knows when it is back. */
  mark: PosterMark | null;
  price: string;
  /** "a day, ≈ US$6". */
  perDay: string;
  /** ". 900.000 ₫ a week.", which carries on the line of `perDay`. */
  perWeek: string;
  facts: string[];
  /** The link to the bike's own page. */
  see: string;
  /** The button that opens a narrow poster. */
  open: string;
  photo: ModelPhoto | null;
  /** Where the bike stands in the photo; null when not known. */
  box: MaskBox | null;
}

export interface PosterContext {
  locale: Locale;
  rates: Rates | null;
  now: Date;
  /** Where each model's bike stands in its cover photo, by slug (lib/photos/bike-box). */
  boxes: Readonly<Record<string, MaskBox | null>>;
  t: ReturnType<typeof useTranslations<'bikes'>>;
}

function posterMark(model: PublicBikeModel, { locale, now, t }: PosterContext): PosterMark | null {
  if (model.availability.status === 'MAINTENANCE') {
    return { kind: 'sign', label: t('status.maintenance') };
  }
  const back = returnDay(model.availability, locale, now);
  if (back === null) return null;
  return {
    kind: 'calendar',
    label: t('poster.backOn', { date: back.date }),
    title: t('poster.backOnTitle'),
    day: back.day,
    month: back.month,
  };
}

/** The status in a word or two: the day a bike is back is on the calendar, unless it is today. */
function posterStatus(model: PublicBikeModel, { locale, now, t }: PosterContext): string {
  const { key } = availabilityView(model.availability, locale, now);
  if (key === 'backToday') return t('poster.backToday');
  return t(`status.${key === 'backOn' ? 'rentedOut' : key}`);
}

/** The posters of the bikes page, free bikes first. */
export function posterViews(
  models: readonly PublicBikeModel[],
  context: PosterContext,
): PosterView[] {
  const { locale, rates, now, boxes, t } = context;
  return posterOrder(models).map(({ model, palette }) => {
    const short = shortName(model.name);
    const estimate = formatEstimate(model.dayVnd, locale, rates, now);
    return {
      slug: model.slug,
      href: ROUTES.bike(model.slug),
      name: model.name,
      word: short.toUpperCase(),
      palette,
      status: posterStatus(model, context),
      gone: model.availability.status !== 'AVAILABLE_TODAY',
      mark: posterMark(model, context),
      price: formatVnd(model.dayVnd),
      perDay: estimate === null ? t('poster.perDay') : t('poster.perDayEstimate', { estimate }),
      perWeek: t('poster.perWeek', { price: formatVnd(model.weekVnd) }),
      facts: bikeFacts(model, (key, values) => t(`facts.${key}`, values)),
      see: t('poster.see', { model: short }),
      open: t('poster.open', { model: model.name }),
      photo: modelPhotos(model)[0] ?? null,
      box: boxes[model.slug] ?? null,
    };
  });
}
