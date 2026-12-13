import type { PublicBikeModel } from '@motorent/contracts/public-site';
import { serverEnv } from '~/config/env/server-env';
import { photoPath } from './photo-path';

/** A model's photos as the site serves them (/photos/…), cover first; unknown origins dropped. */
export function modelPhotoPaths(model: Pick<PublicBikeModel, 'photos'>): string[] {
  const base = serverEnv().S3_PUBLIC_BASE_URL;
  return model.photos.flatMap(({ url }) => {
    const path = photoPath(url, base);
    return path ? [path] : [];
  });
}
