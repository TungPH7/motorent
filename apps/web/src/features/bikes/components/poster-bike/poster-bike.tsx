import Image from 'next/image';
import type { MaskBox } from '~/lib/photos/mask-box';
import type { ModelPhoto } from '~/lib/photos/model-photos';
import { BikeStand } from './bike-stand';
import styles from './poster-bike.module.css';

/** The photo's width (poster-tokens.module.css): the open poster's on a wide screen, a card's. */
const PHOTO_SIZES = '(min-width: 80rem) 42rem, 24rem';

export interface PosterBikeProps {
  photo: ModelPhoto;
  box: MaskBox | null;
  /** The photo's width, where it is not a poster's of the bikes page. */
  sizes?: string;
  /** Not on show: laid ready under the poster, for the bike a guest may choose next. */
  hidden?: boolean;
  /** Fetched at once, wherever it stands on the page. */
  eager?: boolean;
  /**
   * The page's LCP: fetched at once and first, but with no preload, which would take the connection
   * the stylesheets need before the first paint.
   */
  priority: boolean;
}

/**
 * The bike on its poster, cut out of its studio photo, with its shadow on the ground. The heading
 * names the bike: the picture adds nothing a screen reader needs.
 */
export function PosterBike({
  photo,
  box,
  sizes = PHOTO_SIZES,
  hidden = false,
  eager = false,
  priority,
}: PosterBikeProps) {
  return (
    <BikeStand photo={photo} box={box} hidden={hidden}>
      <div className={styles.frame}>
        <Image
          src={photo.src}
          alt=""
          fill
          sizes={sizes}
          className={styles.photo}
          loading={priority || eager ? 'eager' : 'lazy'}
          {...(priority && { fetchPriority: 'high' as const })}
        />
      </div>
    </BikeStand>
  );
}
