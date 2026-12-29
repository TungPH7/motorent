import type { BikeColor } from '@motorent/contracts/bike-colors';
import type { ModelPhoto } from '~/lib/photos/model-photos';

/** The photo of this colour, else a photo with no colour, else null (never another colour's). */
export function unitPhoto<P extends Pick<ModelPhoto, 'color'>>(
  photos: readonly P[],
  color: BikeColor | null,
): P | null {
  return (
    photos.find((photo) => photo.color === color) ??
    photos.find((photo) => photo.color === null) ??
    null
  );
}
