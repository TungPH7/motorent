import { getImageProps } from 'next/image';
import type { CSSProperties } from 'react';
import type { MaskBox } from '~/lib/photos/mask-box';
import type { ModelPhoto } from '~/lib/photos/model-photos';

/**
 * The mask's width in CSS pixels; next/image hands out its double, enough for a bike on a phone's
 * dense screen and on a wide one.
 */
const MASK_WIDTH = 320;
/** A photo of unknown size gets the frame of a phone photo. */
const FALLBACK_RATIO = 4 / 3;
/** A long bike is drawn a little wider, so that every bike looks as large as the next. */
const LENGTH_SHARE = 0.955;
const MAX_LENGTH_SCALE = 1.15;

/** The site's own copy of a depth map; its alpha is the bike. */
function maskUrl(depthSrc: string): string {
  return getImageProps({ src: depthSrc, alt: '', width: MASK_WIDTH, height: MASK_WIDTH }).props.src;
}

const percent = (part: number, whole: number) => `${((part / whole) * 100).toFixed(2)}%`;

/** The bike's own frame, and its photo laid so that the bike fills it. */
function frame({ width, height }: ModelPhoto, box: MaskBox | null): Record<string, string> {
  const photoRatio = box
    ? box.width / box.height
    : width !== null && height !== null
      ? width / height
      : FALLBACK_RATIO;
  const ratio = box ? box.boxWidth / box.boxHeight : photoRatio;
  return {
    '--poster-bike-ratio': ratio.toFixed(4),
    '--poster-bike-scale': Math.min(MAX_LENGTH_SCALE, Math.max(1, ratio * LENGTH_SHARE)).toFixed(3),
    '--poster-photo-ratio': photoRatio.toFixed(4),
    ...(box && {
      '--poster-photo-width': percent(box.width, box.boxWidth),
      '--poster-photo-left': percent(-box.left, box.boxWidth),
      '--poster-photo-top': percent(-box.top, box.boxHeight),
    }),
  };
}

/**
 * How a poster lays out its bike. With the bike's box the depth map cuts it out: the server has read
 * the map to find the box, so the map can be had, and the mask stands in the page's HTML with no
 * script to check it. (A check in the browser asks for the map again, and WebKit then drops the copy
 * the mask is using: the bike blinked.) Without the box the photo shows whole.
 */
export function posterBikeStyle(photo: ModelPhoto, box: MaskBox | null): CSSProperties {
  const mask = box && photo.depthSrc ? maskUrl(photo.depthSrc) : null;
  return {
    ...frame(photo, box),
    ...(mask && { '--poster-mask': `url("${mask}")` }),
  } as CSSProperties;
}
