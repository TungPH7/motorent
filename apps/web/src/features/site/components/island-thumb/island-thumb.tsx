'use client';

import Image from 'next/image';
import { bikeBoxStyle, type IslandBike } from '../island-section/use-island-section';
import styles from './island-thumb.module.css';
import { useIslandThumb } from './use-island-thumb';

/** The widths of a thumb and of the bike in it (home-tokens.module.css: --size-island-thumb-*). */
const THUMB_SIZES = '6.5rem';
const BIKE_SIZES = '4rem';

export interface IslandThumbProps {
  photo: IslandBike['photo'];
  island: IslandBike['island'];
}

/**
 * A bike's little picture in the list: the bike standing on its island, put together here from the
 * island image and the cut-out photo exactly as the stage does it, with no canvas. The bike fades
 * in once the small copy of its depth map is in. Without an island image or a depth map, when the
 * map cannot load, on a data-saving connection or without script, it is the plain cover photo.
 */
export function IslandThumb({ photo, island }: IslandThumbProps) {
  const { photoRef, onIsland, maskReady, maskStyle } = useIslandThumb(photo, island);
  if (island === null || !onIsland) {
    return (
      <span className={styles.thumb} data-thumb="photo">
        <Image src={photo.src} alt="" fill sizes={THUMB_SIZES} className={styles.photo} />
      </span>
    );
  }
  return (
    <span
      className={styles.thumb}
      data-thumb="island"
      data-mask={maskReady ? 'ready' : undefined}
      style={maskStyle}
    >
      <span className={styles.scene}>
        <Image src={island.src} alt="" fill sizes={THUMB_SIZES} className={styles.island} />
        <span className={styles.bike} style={bikeBoxStyle(photo.ratio)}>
          <Image
            ref={photoRef}
            src={photo.src}
            alt=""
            fill
            sizes={BIKE_SIZES}
            className={styles.cutout}
          />
        </span>
      </span>
    </span>
  );
}
