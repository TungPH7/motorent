import type { BikeColor } from '@motorent/contracts/bike-colors';
import type { PublicBikeModel } from '@motorent/contracts/public-site';
import { serverEnv } from '~/config/env/server-env';
import { photoPath } from './photo-path';

/** A model photo as the site serves it (/photos/…), with its depth map when it has one. */
export interface ModelPhoto {
  src: string;
  /** The depth map that lets the photo move (packages/living-photo); null without one. */
  depthSrc: string | null;
  /** Its size as the api measured it; null when not known. */
  width: number | null;
  height: number | null;
  /** The colour of the bike it shows; null when it serves every colour. */
  color: BikeColor | null;
}

/**
 * A model's photos as the site serves them, cover first; a photo from an unknown origin is left
 * out, a depth map the site may not serve is dropped (the photo stays still).
 */
export function modelPhotos(model: Pick<PublicBikeModel, 'photos'>): ModelPhoto[] {
  const base = serverEnv().S3_PUBLIC_BASE_URL;
  return model.photos.flatMap(({ url, depthUrl, width, height, color }) => {
    const src = photoPath(url, base);
    if (src === null) return [];
    const depthSrc = depthUrl === null ? null : photoPath(depthUrl, base);
    return [{ src, depthSrc, width, height, color }];
  });
}

/** A model's photo paths only (/photos/…), cover first; unknown origins dropped. */
export function modelPhotoPaths(model: Pick<PublicBikeModel, 'photos'>): string[] {
  return modelPhotos(model).map(({ src }) => src);
}
