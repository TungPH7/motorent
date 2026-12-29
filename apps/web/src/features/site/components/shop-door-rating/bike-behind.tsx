'use client';

import Image from 'next/image';
import { useLivingPhoto } from '~/components/bikes/living-photo/use-living-photo';
import styles from './shop-door-rating.module.css';
import { useBikeBehind, type BikeBehindProps } from './use-bike-behind';

/** The photo's widths (shop-door-rating.module.css): 300 px on the wide board, 151 on a phone. */
const BIKE_SIZES = '(min-width: 64rem) 19rem, 10rem';

/**
 * The hero model's bike inside the shop, behind the door's glass: a still cut-out, as frame 4's
 * parked bike (the living photo's own logic, never a canvas). Until its depth map is in, and for
 * good without one, the whole photo is multiplied into the glass instead, so the white of a studio
 * photo leaves only the bike.
 */
export function BikeBehind(props: BikeBehindProps) {
  const { frameRef, imageRef, hasMap, frameStyle } = useLivingPhoto(props.src, props.depthSrc, {
    cutout: true,
    still: true,
  });
  const { ratioStyle } = useBikeBehind(props);
  return (
    <div
      ref={frameRef}
      className={styles.bike}
      style={{ ...ratioStyle, ...frameStyle }}
      data-bike-behind=""
      data-mask={hasMap ? 'ready' : undefined}
    >
      <Image
        ref={imageRef}
        src={props.src}
        alt=""
        fill
        loading="lazy"
        sizes={BIKE_SIZES}
        className={styles.bikePhoto}
      />
    </div>
  );
}
