import type { Photo } from '@motorent/contracts/photos';
import { usePublicPhotoUrl } from '~/lib/photos/use-public-photo-url';

export interface PublicPhotoProps {
  photo: Photo;
  alt: string;
  /** Sizes the picture, and the empty box that stands for it while its address loads. */
  className: string | undefined;
}

/** A photo the site shows, from its public address. */
export function PublicPhoto({ photo, alt, className }: PublicPhotoProps) {
  const url = usePublicPhotoUrl(photo);
  return url === undefined ? (
    <span className={className} aria-hidden="true" />
  ) : (
    <img src={url} alt={alt} className={className} />
  );
}
