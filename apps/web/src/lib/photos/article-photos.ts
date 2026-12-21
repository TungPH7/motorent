import type { PublicArticle } from '@motorent/contracts/public-articles';
import { serverEnv } from '~/config/env/server-env';
import { photoPath } from './photo-path';

/** A photo of an article as the page draws it: the site's own path and the size, when known. */
export interface ArticlePhoto {
  src: string;
  width: number | null;
  height: number | null;
}

/** An article's photos by id, loaded from the site's /photos; any the site may not serve are left out. */
export function articlePhotos(photos: PublicArticle['photos']): Record<string, ArticlePhoto> {
  const base = serverEnv().S3_PUBLIC_BASE_URL;
  return Object.fromEntries(
    Object.entries(photos).flatMap(([id, { url, width, height }]) => {
      const src = photoPath(url, base);
      return src ? [[id, { src, width, height }]] : [];
    }),
  );
}
