import Image from 'next/image';
import type { CSSProperties } from 'react';
import styles from './parked-bike.module.css';

/** The photo's width when a tall sign has its larger bike (price-tokens.module.css). */
const PHOTO_SIZES = '27rem';

export interface ParkedBikeProps {
  src: string;
  /** How the photo is laid and cut out, as on the bike's poster (bikes/poster-bike-style). */
  style: CSSProperties;
  cutOut: boolean;
}

/**
 * The bike parked by the sign, on a wide screen only: fetched when it is on show, so never by a
 * phone. The rows name the bikes; the picture adds nothing a screen reader needs.
 */
export function ParkedBike({ src, style, cutOut }: ParkedBikeProps) {
  return (
    <div className={styles.bike} style={style} data-cutout={cutOut || undefined}>
      <div className={styles.frame}>
        <Image src={src} alt="" fill sizes={PHOTO_SIZES} className={styles.photo} />
      </div>
    </div>
  );
}
