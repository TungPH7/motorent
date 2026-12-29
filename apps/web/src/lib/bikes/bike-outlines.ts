import type { PublicBikeModel } from '@motorent/contracts/public-site';
import type { MaskBox } from '~/lib/photos/mask-box';
import { modelPhotos, type ModelPhoto } from '~/lib/photos/model-photos';
import type { PosterContext } from './poster-mark';
import type { UnitView } from './unit-view';

/** How a model's bikes without a photo are drawn: the model's shape in each one's own paint. */
export interface BikeOutlines {
  /** The photo whose depth map gives the shape, and where the bike stands in it. */
  photo: ModelPhoto;
  box: MaskBox;
  /** "No photo yet". */
  tag: string;
  /** "The shape of a VinFast Evo in blue paint", by the bike's key: only bikes drawn this way. */
  labels: Readonly<Record<string, string>>;
}

/** The first photo with a depth map that has been read. */
function modelShape(
  model: Pick<PublicBikeModel, 'name' | 'photos'>,
  boxes: PosterContext['boxes'],
): Pick<BikeOutlines, 'photo' | 'box'> | null {
  for (const photo of modelPhotos(model)) {
    const box = boxes[photo.src];
    if (photo.depthSrc !== null && box) return { photo, box };
  }
  return null;
}

/**
 * The outlines of a model's bikes that have a paint and no photo. Null, so that nothing goes to the
 * browser, when there is no such bike or no shape to draw it with.
 */
export function bikeOutlines(
  model: Pick<PublicBikeModel, 'name' | 'photos'>,
  units: readonly Pick<UnitView, 'key' | 'color' | 'photo'>[],
  { boxes, t }: Pick<PosterContext, 'boxes' | 't'>,
): BikeOutlines | null {
  const labels = units.flatMap(({ key, color, photo }): [string, string][] =>
    photo === null && color !== null
      ? [[key, t('pick.outline', { model: model.name, paint: t(`colors.withBike.${color}`) })]]
      : [],
  );
  if (labels.length === 0) return null;
  const shape = modelShape(model, boxes);
  return shape && { ...shape, tag: t('pick.noPhoto'), labels: Object.fromEntries(labels) };
}
