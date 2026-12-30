import type { CSSProperties } from 'react';
import { bikeCut } from '~/lib/photos/bike-cut';
import type { MaskBox } from '~/lib/photos/mask-box';
import type { ModelPhoto } from '~/lib/photos/model-photos';

/** A long bike is drawn a little wider, so that every bike looks as large as the next. */
const LENGTH_SHARE = 0.955;
const MAX_LENGTH_SCALE = 1.15;

/**
 * How a poster lays out its bike. With the bike's box the depth map cuts it out: the server has read
 * the map to find the box, so the map can be had, and the mask stands in the page's HTML with no
 * script to check it. (A check in the browser asks for the map again, and WebKit then drops the copy
 * the mask is using: the bike blinked.) Without the box the photo shows whole.
 */
export function posterBikeStyle(photo: ModelPhoto, box: MaskBox | null): CSSProperties {
  const { ratio, photoRatio, photo: laid, mask } = bikeCut(photo, box);
  return {
    '--poster-bike-ratio': ratio.toFixed(4),
    '--poster-bike-scale': Math.min(MAX_LENGTH_SCALE, Math.max(1, ratio * LENGTH_SHARE)).toFixed(3),
    '--poster-photo-ratio': photoRatio.toFixed(4),
    ...(laid && {
      '--poster-photo-width': laid.width,
      '--poster-photo-left': laid.left,
      '--poster-photo-top': laid.top,
    }),
    ...(mask !== null && { '--poster-mask': mask }),
  } as CSSProperties;
}
