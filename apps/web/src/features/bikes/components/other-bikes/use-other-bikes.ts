import type { PublicBikeModel } from '@motorent/contracts/public-site';
import { useTranslations } from 'next-intl';
import { firstUnit } from '~/lib/bikes/first-unit';
import type { PosterContext } from '~/lib/bikes/poster-mark';
import { formatVnd } from '~/lib/format/money';
import { posterViews, type PosterUnit, type PosterView } from '../bike-list-page/poster-views';
import { otherModels } from './other-models';

export interface OtherBikesProps extends Omit<PosterContext, 't'> {
  /** Every model of the shop, in its own order. */
  models: readonly PublicBikeModel[];
  /** The model of the page. */
  slug: string;
}

/** The part of a model's poster that its link shows. */
export interface OtherBike extends Pick<
  PosterView,
  'slug' | 'href' | 'name' | 'word' | 'palette' | 'gone' | 'photo' | 'box' | 'outlines'
> {
  /** The bike the poster starts with; undefined while the api lists none. */
  unit: PosterUnit | undefined;
  /** "150.000 ₫ a day". */
  price: string;
  /** "Back on 3 January", "In maintenance"; null for a model that is free today. */
  away: string | null;
}

function awayWords({ gone, mark, status }: PosterView): string | null {
  if (!gone) return null;
  return mark?.kind === 'calendar' ? mark.label : status;
}

/**
 * The bikes to look at next, as their posters on the bikes page show them: the same colour, the
 * same words, and the photo or the outline of the bike the poster starts with.
 */
export function useOtherBikes({ models, slug, ...context }: OtherBikesProps) {
  const t = useTranslations('bikes');
  const posters = posterViews(models, { ...context, t });
  const bikes = otherModels(models, slug).flatMap((model): OtherBike[] => {
    const poster = posters.find((view) => view.slug === model.slug);
    if (!poster) return [];
    const { href, name, word, palette, gone, units, outlines } = poster;
    const unit = units[firstUnit(units)];
    const { photo, box } = unit ?? poster;
    return [
      {
        slug: model.slug,
        href,
        name,
        word,
        palette,
        gone,
        photo,
        box,
        unit,
        outlines,
        price: t('rates.perDay', { price: formatVnd(model.dayVnd) }),
        away: awayWords(poster),
      },
    ];
  });
  return { label: t('others'), bikes };
}
