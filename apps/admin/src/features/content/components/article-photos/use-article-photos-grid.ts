import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { errorMessage } from '~/lib/http/error-message';
import { usePhotoQueue } from '~/lib/photos/use-photo-queue';
import { useArticlePhotos } from '../../model/use-article-photos';

/** The photos of the article that can go in the text, and those still on this phone. */
export function useArticlePhotosGrid(articleId: string) {
  const t = useDynamicTranslations();
  const photos = useArticlePhotos(articleId);
  const queue = usePhotoQueue({ ownerType: 'ARTICLE', ownerId: articleId });
  return {
    // A photo taken off the site is not offered again.
    photos: (photos.data?.data ?? []).filter((photo) => !photo.hidden),
    isLoading: photos.isPending,
    loadError: photos.isError ? errorMessage(t, photos.error) : null,
    waiting: queue.pending.length,
    failed: queue.failed.length,
  };
}
