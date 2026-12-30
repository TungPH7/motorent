import Image from 'next/image';
import { BikeCutout } from '~/components/bikes/bike-cutout/bike-cutout';
import { coverSizes } from './cover-sizes';
import type { LetterStamp } from './letter-stamps';
import styles from './letter-marks.module.css';

/** A bike's width, near that of the stamp it stands on whole: as large as on an open letter. */
const BIKE_SIZES = '(min-width: 64rem) 6rem, 4rem';

/** A letter's stamp. A bike is always whole on it: its marks are never cut off. */
export function Stamp({ stamp }: { stamp: LetterStamp | null }) {
  return (
    <span className={styles.stamp}>
      <span
        className={styles.paper}
        data-stamp=""
        data-palette={stamp?.kind === 'bike' ? stamp.palette : undefined}
      >
        <span className={styles.window}>
          {stamp?.kind === 'bike' && (
            <span className={styles.bike}>
              <BikeCutout photo={stamp.photo} box={stamp.box} sizes={BIKE_SIZES} />
            </span>
          )}
          {stamp?.kind === 'guide' && (
            <Image
              src={stamp.photo.src}
              alt=""
              fill
              sizes={coverSizes(stamp.photo)}
              className={styles.view}
            />
          )}
        </span>
      </span>
    </span>
  );
}
