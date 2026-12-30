import type { PublicBikeModel, PublicSite } from '@motorent/contracts/public-site';
import { useTranslations } from 'next-intl';
import { ROUTES } from '~/config/routes';
import { shortName } from '~/lib/bikes/short-name';
import { deliveryRuleView } from '~/lib/format/delivery';
import { formatVnd } from '~/lib/format/money';
import type { MaskBox } from '~/lib/photos/mask-box';
import { modelPhotos } from '~/lib/photos/model-photos';

/** The advertisement has room for this many models. */
export const AD_BIKES = 3;

export interface BikeAdProps {
  /** Every model of the shop, in its own order. */
  models: readonly PublicBikeModel[];
  delivery: PublicSite['delivery'];
  /** Where the bike stands in the models' photos, by the photo's `src` (lib/photos/bike-box). */
  boxes: Readonly<Record<string, MaskBox | null>>;
}

/** The models with a photo, then the others, each in the shop's order: an advertisement shows. */
function photosFirst(models: readonly PublicBikeModel[]) {
  const all = models.map((model) => ({ model, photo: modelPhotos(model)[0] ?? null }));
  return [...all.filter(({ photo }) => photo), ...all.filter(({ photo }) => !photo)].slice(
    0,
    AD_BIKES,
  );
}

/** The advertisement's words and bikes, with their real price for a day. */
export function useBikeAd({ models, delivery, boxes }: BikeAdProps) {
  const t = useTranslations('guides.ad');
  const price = useTranslations('bikes.rates');
  return {
    title: t('title'),
    /** Only while the shop has a delivery rule: the site never promises what it does not know. */
    delivery: deliveryRuleView(delivery) === null ? null : t('delivery'),
    perDay: t('perDay'),
    see: t('see'),
    bikes: photosFirst(models).map(({ model, photo }) => {
      const day = formatVnd(model.dayVnd);
      return {
        slug: model.slug,
        href: ROUTES.bike(model.slug),
        name: model.name,
        shortName: shortName(model.name),
        price: day,
        pricePerDay: price('perDay', { price: day }),
        photo,
        box: photo && (boxes[photo.src] ?? null),
      };
    }),
  };
}
