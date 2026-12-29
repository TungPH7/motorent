import Image from 'next/image';
import type { MaskBox } from '~/lib/photos/mask-box';
import type { ModelPhoto } from '~/lib/photos/model-photos';
import styles from './poster-bike.module.css';
import { posterBikeStyle } from './poster-bike-style';

/** The photo's width (poster-tokens.module.css): the open poster's on a wide screen, a card's. */
const PHOTO_SIZES = '(min-width: 80rem) 42rem, 24rem';

/**
 * The bike on its poster, cut out of its studio photo, with its shadow on the ground. The heading
 * names the bike: the picture adds nothing a screen reader needs.
 */
export function PosterBike({ photo, box }: { photo: ModelPhoto | null; box: MaskBox | null }) {
  if (photo === null) return null;
  return (
    <div
      className={styles.bike}
      style={posterBikeStyle(photo, box)}
      data-cutout={box && photo.depthSrc ? 'true' : undefined}
    >
      <div className={styles.frame}>
        <Image src={photo.src} alt="" fill sizes={PHOTO_SIZES} className={styles.photo} />
      </div>
    </div>
  );
}
