'use client';

import Image from 'next/image';
import { useLivingPhoto } from '~/components/bikes/living-photo/use-living-photo';
import styles from './rent-steps.module.css';

/** The photo's widths (rent-steps.module.css): 330 board pixels wide, 224 px on a phone. */
const BIKE_SIZES = '(min-width: 64rem) 21rem, 14rem';

/**
 * The hero model's photo parked at the hotel (ruling P-1): a still cut-out, the bike without its
 * background (the photo and its depth map as a mask, never a canvas), or the whole photo as a
 * white-bordered card until the map is in, and for good without one. The living photo's own logic
 * (useLivingPhoto: the map loads after the photo, never on a data-saving connection, a failed map
 * leaves the card), with frame 4's own styles: LivingPhoto's stylesheet, shared with the islands,
 * would split the home page's render-blocking stylesheets (check:stylesheets).
 */
export function ParkedBike({ src, depthSrc }: { src: string; depthSrc: string | null }) {
  const { frameRef, imageRef, hasMap, cutoutState, frameStyle } = useLivingPhoto(src, depthSrc, {
    cutout: true,
    still: true,
  });
  return (
    <div
      ref={frameRef}
      className={styles.photoFrame}
      style={frameStyle}
      data-mask={hasMap ? 'ready' : undefined}
      data-cutout={cutoutState}
    >
      <Image
        ref={imageRef}
        src={src}
        alt=""
        fill
        loading="lazy"
        sizes={BIKE_SIZES}
        className={styles.photo}
      />
    </div>
  );
}
