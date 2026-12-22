import { usePhotos } from '~/lib/photos/photos-query';

/** The photos of an article (all languages share them); none to load before its first save. */
export function useArticlePhotos(articleId: string | null) {
  return usePhotos('ARTICLE', articleId ?? '', { enabled: articleId !== null });
}
