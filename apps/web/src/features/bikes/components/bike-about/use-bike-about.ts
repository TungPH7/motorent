import type { PublicBikeModel } from '@motorent/contracts/public-site';
import { useTranslations } from 'next-intl';
import { unitPhoto } from '~/lib/bikes/unit-photo';
import { modelPhotos, type ModelPhoto } from '~/lib/photos/model-photos';

/**
 * The model's photos that the poster never shows. One of a colour the shop has no bike of is left
 * out: the page shows the bikes a guest can ask for.
 */
function otherPhotos(model: PublicBikeModel): ModelPhoto[] {
  const photos = modelPhotos(model);
  const { units } = model;
  if (units.length === 0) return photos.slice(1);
  const colors = new Set(units.map(({ color }) => color));
  const inPoster = new Set(units.map(({ color }) => unitPhoto(photos, color)));
  return photos.filter(
    (photo) => !inPoster.has(photo) && (photo.color === null || colors.has(photo.color)),
  );
}

export function useBikeAbout(model: PublicBikeModel, hasDescription: boolean) {
  const t = useTranslations('bikes');
  const photos = otherPhotos(model);
  return {
    title: hasDescription ? t('aboutHeading') : t('photos'),
    photos: photos.map(({ src }, index) => ({
      src,
      alt: t('photoAlt', { model: model.name, n: index + 1, count: photos.length }),
    })),
  };
}
