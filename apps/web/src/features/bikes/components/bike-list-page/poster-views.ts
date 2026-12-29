import type { PublicBikeModel } from '@motorent/contracts/public-site';
import { localeSettings } from '~/config/i18n';
import { ROUTES } from '~/config/routes';
import { bikeFacts } from '~/lib/bikes/bike-facts';
import { bikeOutlines, type BikeOutlines } from '~/lib/bikes/bike-outlines';
import { modelStatus } from '~/lib/bikes/model-status';
import { posterMark, type PosterContext, type PosterMark } from '~/lib/bikes/poster-mark';
import { posterOrder, type PosterPalette } from '~/lib/bikes/poster-order';
import { shortName } from '~/lib/bikes/short-name';
import { unitViews, type UnitView } from '~/lib/bikes/unit-view';
import { formatEstimate, formatVnd } from '~/lib/format/money';
import type { MaskBox } from '~/lib/photos/mask-box';
import { modelPhotos, type ModelPhoto } from '~/lib/photos/model-photos';
import { NARROW_CHIPS, restCount, WIDE_CHIPS } from '../paint-chips/chip-layout';

/** What a poster needs of each bike of the model: it goes to the browser, so no more than that. */
export type PosterUnit = Pick<
  UnitView,
  'key' | 'color' | 'year' | 'line' | 'label' | 'gone' | 'mark' | 'photo' | 'box'
> & {
  /** The model's page, opened at this bike. */
  href: string;
};

/** The chip that stands for the bikes with none of their own. */
export interface MoreChip {
  /** "+6". */
  text: string;
  /** "6 more bikes". */
  label: string;
}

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
  /** The model's bikes in the site's order; empty while the api lists none. */
  units: PosterUnit[];
  /** The name of their group: "The VinFast Evo bikes in our shop". */
  unitsLabel: string;
  /** For the bikes that have no room on an open poster or a card, and on a narrow poster. */
  more: { wide: MoreChip | null; narrow: MoreChip | null };
  /** How the bikes without a photo are drawn; null when there is none to draw. */
  outlines: BikeOutlines | null;
  /** The model's cover, for a poster without `units`: each bike has its own photo. */
  photo: ModelPhoto | null;
  /** Where the bike stands in the photo; null when not known. */
  box: MaskBox | null;
}

function posterUnits(model: PublicBikeModel, context: PosterContext): PosterUnit[] {
  return unitViews(model, context).map(
    ({ key, color, year, line, label, gone, mark, photo, box, plate }) => ({
      key,
      color,
      year,
      line,
      label,
      gone,
      mark,
      photo,
      box,
      href: ROUTES.bikeUnit(model.slug, plate),
    }),
  );
}

function moreChip(total: number, max: number, { locale, t }: PosterContext): MoreChip | null {
  const count = restCount(total, max);
  if (count === 0) return null;
  const { languageTag } = localeSettings[locale];
  return {
    text: new Intl.NumberFormat(languageTag, { signDisplay: 'always' }).format(count),
    label: t('units.more', { count }),
  };
}

/** The posters of the bikes page, free bikes first. */
export function posterViews(
  models: readonly PublicBikeModel[],
  context: PosterContext,
): PosterView[] {
  const { locale, rates, now, boxes, t } = context;
  return posterOrder(models).map(({ model, palette }) => {
    const short = shortName(model.name);
    const units = posterUnits(model, context);
    const photo = units.length > 0 ? null : (modelPhotos(model)[0] ?? null);
    const estimate = formatEstimate(model.dayVnd, locale, rates, now);
    return {
      slug: model.slug,
      href: ROUTES.bike(model.slug),
      name: model.name,
      word: short.toUpperCase(),
      palette,
      status: modelStatus(model, context),
      gone: model.availability.status !== 'AVAILABLE_TODAY',
      mark: posterMark(model.availability, context),
      price: formatVnd(model.dayVnd),
      perDay: estimate === null ? t('poster.perDay') : t('poster.perDayEstimate', { estimate }),
      perWeek: t('poster.perWeek', { price: formatVnd(model.weekVnd) }),
      facts: bikeFacts(model, (key, values) => t(`facts.${key}`, values)),
      see: t('poster.see', { model: short }),
      open: t('poster.open', { model: model.name }),
      units,
      unitsLabel: t('units.group', { model: model.name }),
      more: {
        wide: moreChip(units.length, WIDE_CHIPS, context),
        narrow: moreChip(units.length, NARROW_CHIPS, context),
      },
      outlines: bikeOutlines(model, units, context),
      photo,
      box: photo === null ? null : (boxes[photo.src] ?? null),
    };
  });
}
