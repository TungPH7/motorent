import { currentPhoto } from '~/lib/photos/current-photo';
import { usePhotos } from '~/lib/photos/photos-query';
import { useHidePhoto } from '~/lib/photos/use-hide-photo';

/** The image of a model's island on the site's home page. */
export function useBikeModelIsland(modelId: string) {
  const photos = usePhotos('BIKE_MODEL', modelId);
  const { hide, hiding } = useHidePhoto('BIKE_MODEL', modelId, 'fleet.island.removed');
  return { island: currentPhoto(photos.data?.data ?? [], 'BIKE_ISLAND'), hide, hiding };
}
