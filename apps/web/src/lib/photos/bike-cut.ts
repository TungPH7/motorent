import { getImageProps } from 'next/image';
import type { MaskBox } from './mask-box';
import type { ModelPhoto } from './model-photos';

/**
 * The mask's width in CSS pixels; next/image hands out its double, enough for a bike on a phone's
 * dense screen and on a wide one.
 */
const MASK_WIDTH = 320;
/** A photo of unknown size gets the frame of a phone photo. */
const FALLBACK_RATIO = 4 / 3;

/** The site's own copy of a depth map; its alpha is the bike. */
function maskUrl(depthSrc: string): string {
  return getImageProps({ src: depthSrc, alt: '', width: MASK_WIDTH, height: MASK_WIDTH }).props.src;
}

const percent = (part: number, whole: number) => `${((part / whole) * 100).toFixed(2)}%`;

/** How to lay a bike's photo so that the bike in it, and not the studio round it, fills a frame. */
export interface BikeCut {
  /** The frame's own ratio: the bike's, or the photo's when no one knows where the bike is. */
  ratio: number;
  photoRatio: number;
  /** The photo's width and place in the frame, in its shares; null when the photo is the frame. */
  photo: { width: string; left: string; top: string } | null;
  /** The mask that cuts the bike out, as a CSS image; null when the photo shows whole. */
  mask: string | null;
}

export function bikeCut({ width, height, depthSrc }: ModelPhoto, box: MaskBox | null): BikeCut {
  const photoRatio = box
    ? box.width / box.height
    : width !== null && height !== null
      ? width / height
      : FALLBACK_RATIO;
  return {
    ratio: box ? box.boxWidth / box.boxHeight : photoRatio,
    photoRatio,
    photo: box && {
      width: percent(box.width, box.boxWidth),
      left: percent(-box.left, box.boxWidth),
      top: percent(-box.top, box.boxHeight),
    },
    mask: box && depthSrc ? `url("${maskUrl(depthSrc)}")` : null,
  };
}
