import type { PublicBikeModel } from '@motorent/contracts/public-site';
import { ROUTES } from '~/config/routes';
import { bikeFacts } from '~/lib/bikes/bike-facts';
import {
  posterMark,
  posterStatus,
  type PosterContext,
  type PosterMark,
} from '~/lib/bikes/poster-mark';
import { posterOrder, type PosterPalette } from '~/lib/bikes/poster-order';
import { shortName } from '~/lib/bikes/short-name';
import { formatEstimate, formatVnd } from '~/lib/format/money';
import type { MaskBox } from '~/lib/photos/mask-box';
import { modelPhotos, type ModelPhoto } from '~/lib/photos/model-photos';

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

/** The posters of the bikes page, free bikes first. */
export function posterViews(
  models: readonly PublicBikeModel[],
  context: PosterContext,
): PosterView[] {
  const { locale, rates, now, boxes, t } = context;
  return posterOrder(models).map(({ model, palette }) => {
    const short = shortName(model.name);
    const photo = modelPhotos(model)[0] ?? null;
    const estimate = formatEstimate(model.dayVnd, locale, rates, now);
    return {
      slug: model.slug,
      href: ROUTES.bike(model.slug),
      name: model.name,
      word: short.toUpperCase(),
      palette,
      status: posterStatus(model.availability, context),
      gone: model.availability.status !== 'AVAILABLE_TODAY',
      mark: posterMark(model.availability, context),
      price: formatVnd(model.dayVnd),
      perDay: estimate === null ? t('poster.perDay') : t('poster.perDayEstimate', { estimate }),
      perWeek: t('poster.perWeek', { price: formatVnd(model.weekVnd) }),
      facts: bikeFacts(model, (key, values) => t(`facts.${key}`, values)),
      see: t('poster.see', { model: short }),
      open: t('poster.open', { model: model.name }),
      photo,
      box: photo === null ? null : (boxes[photo.src] ?? null),
    };
  });
}
