import { SHOP_PHOTO_OWNER_ID } from '@motorent/contracts/photos';
import { currentPhoto } from '~/lib/photos/current-photo';
import { usePhotos } from '~/lib/photos/photos-query';
import { useHidePhoto } from '~/lib/photos/use-hide-photo';

/** The home hero's two images: one for wide screens, one for phones. */
export function useHomeHero() {
  const photos = usePhotos('SHOP', SHOP_PHOTO_OWNER_ID);
  const { hide, hiding } = useHidePhoto('SHOP', SHOP_PHOTO_OWNER_ID, 'homeSettings.removed');
  const list = photos.data?.data ?? [];
  const wide = currentPhoto(list, 'HOME_HERO_WIDE');
  const tall = currentPhoto(list, 'HOME_HERO_TALL');
  return {
    ownerId: SHOP_PHOTO_OWNER_ID,
    blocks: [
      { key: 'wide', kind: 'HOME_HERO_WIDE', photo: wide },
      { key: 'tall', kind: 'HOME_HERO_TALL', photo: tall },
    ] as const,
    /** Known to have neither: the site's hero then shows the first bike's photo. */
    hasNone: photos.isSuccess && wide === undefined && tall === undefined,
    isLoading: photos.isPending,
    error: photos.error,
    retry: () => void photos.refetch(),
    hide,
    hiding,
  };
}
