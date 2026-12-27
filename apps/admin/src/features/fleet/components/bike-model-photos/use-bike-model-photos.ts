import { useHidePhoto } from '~/lib/photos/use-hide-photo';
import { usePhotos } from '~/lib/photos/photos-query';

/** The photos of a model for the site: the first one shown is its cover; any can be hidden. */
export function useBikeModelPhotos(modelId: string) {
  const photos = usePhotos('BIKE_MODEL', modelId);
  const { hide, hiding } = useHidePhoto('BIKE_MODEL', modelId, 'fleet.photos.saved');
  // The island is filed under the model too, but it is not a photo of the bike.
  const list = (photos.data?.data ?? []).filter((photo) => photo.kind === 'BIKE_MODEL');
  return {
    photos: list,
    coverId: list.find((photo) => !photo.hidden)?.id,
    hide,
    hiding,
  };
}
