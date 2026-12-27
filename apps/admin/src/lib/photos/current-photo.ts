import type { Photo, PhotoKind } from '@motorent/contracts/photos';

/** The photo the site shows for a single-photo kind: the newest one not taken off. */
export function currentPhoto(photos: readonly Photo[], kind: PhotoKind): Photo | undefined {
  return photos.filter((photo) => photo.kind === kind && !photo.hidden).at(-1);
}
