import type { Photo } from '@motorent/contracts/photos';
import { usePublicPhotoUrl } from '~/lib/photos/use-public-photo-url';

export interface ArticlePhotoImageProps {
  photo: Photo;
  alt: string;
  className?: string | undefined;
  /** Shown until the photo's public address is known. */
  placeholderClassName?: string | undefined;
}

/** One article photo from its public address (they are in the public bucket, like model photos). */
export function ArticlePhotoImage({
  photo,
  alt,
  className,
  placeholderClassName,
}: ArticlePhotoImageProps) {
  const url = usePublicPhotoUrl(photo);
  return url === undefined ? (
    <span className={placeholderClassName} aria-hidden="true" />
  ) : (
    <img
      src={url}
      alt={alt}
      className={className}
      width={photo.width ?? undefined}
      height={photo.height ?? undefined}
      loading="lazy"
    />
  );
}
