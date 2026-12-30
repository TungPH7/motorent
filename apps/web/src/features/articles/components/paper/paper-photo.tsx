import Image from 'next/image';
import styles from './paper-photo.module.css';

export interface PaperPhotoProps {
  /** The site's path of a guide's cover. */
  src: string;
  sizes: string;
  /** What it shows, where no headline beside it says so. */
  alt?: string;
  /** The page's largest picture, its LCP: fetched at once and first; the others when they near. */
  first?: boolean;
}

/**
 * A guide's photo in the frame the page's stylesheet gives it (`--paper-photo-ratio`), so its
 * arrival moves nothing. In a list of guides it is for the eye only: the headline of the same link
 * names the guide.
 */
export function PaperPhoto({ src, sizes, alt = '', first = false }: PaperPhotoProps) {
  return (
    <span className={styles.frame} data-photo="">
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        className={styles.photo}
        loading={first ? 'eager' : 'lazy'}
        {...(first && { fetchPriority: 'high' as const })}
      />
    </span>
  );
}
