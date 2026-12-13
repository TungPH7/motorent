import type { Photo } from '@motorent/contracts/photos';
import styles from './bike-model-photos.module.css';
import { usePublicPhotoUrl } from '~/lib/photos/use-public-photo-url';

/** One model photo, from its public address. */
export function BikeModelPhoto({ photo, alt }: { photo: Photo; alt: string }) {
  const url = usePublicPhotoUrl(photo);
  return url === undefined ? (
    <span className={styles.placeholder} aria-hidden="true" />
  ) : (
    <img src={url} alt={alt} className={styles.image} loading="lazy" />
  );
}
