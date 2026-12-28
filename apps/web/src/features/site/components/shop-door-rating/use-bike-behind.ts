import type { CSSProperties } from 'react';

/** The photo behind the glass (/photos/…), its depth map, and its ratio ("984 / 900"). */
export interface BikeBehindProps {
  src: string;
  depthSrc: string | null;
  /** Null when the photo's size is unknown: the stylesheet has a usual one. */
  ratio: string | null;
}

/** The custom property that gives the bike's box its photo's ratio (shop-door-rating.module.css). */
const BIKE_RATIO_PROPERTY = '--rating-bike-ratio';

/** The style that shapes the bike's box as its photo, so nothing moves when the photo loads. */
export function useBikeBehind({ ratio }: Pick<BikeBehindProps, 'ratio'>) {
  return {
    ratioStyle: ratio === null ? undefined : ({ [BIKE_RATIO_PROPERTY]: ratio } as CSSProperties),
  };
}
