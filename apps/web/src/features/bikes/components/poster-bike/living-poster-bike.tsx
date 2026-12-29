'use client';

import Image from 'next/image';
import { useLivingPhoto } from '~/components/bikes/living-photo/use-living-photo';
import type { MaskBox } from '~/lib/photos/mask-box';
import type { ModelPhoto } from '~/lib/photos/model-photos';
import { BikeStand } from './bike-stand';
import styles from './poster-bike.module.css';

export interface LivingPosterBikeProps {
  photo: ModelPhoto;
  box: MaskBox | null;
  /** The picture's name: "VinFast Evo, Red". */
  alt: string;
  sizes: string;
  /** Not on show: laid ready under the poster, and still. The page has one canvas at a time. */
  hidden: boolean;
}

/**
 * The bike on its poster, which may come alive: the poster's own mask cuts it out from the first
 * paint, and the canvas draws it without its background. The living photo's own logic, with the
 * poster's styles: LivingPhoto's stylesheet, shared with the home page's islands, would bring the
 * posters' to the home page (check:stylesheets). It is fetched at once: the first one is the page's
 * LCP, and one the guest calls for is waited for.
 */
export function LivingPosterBike({ photo, box, alt, sizes, hidden }: LivingPosterBikeProps) {
  const { frameRef, imageRef, canvasRef, hasCanvas, living } = useLivingPhoto(
    photo.src,
    // Without the bike's place in it, the photo stands whole and still.
    box ? photo.depthSrc : null,
    { cutout: false, cutByPage: true, still: hidden },
  );
  return (
    <BikeStand photo={photo} box={box} hidden={hidden}>
      <div ref={frameRef} className={styles.frame} data-living={living ? 'on' : undefined}>
        <Image
          ref={imageRef}
          src={photo.src}
          alt={alt}
          fill
          loading="eager"
          fetchPriority="high"
          sizes={sizes}
          className={styles.photo}
        />
        {hasCanvas && <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />}
      </div>
    </BikeStand>
  );
}
