/** Where the bike stands in its photo, in the photo's pixels. */
export interface MaskBox {
  /** The photo's own size. */
  width: number;
  height: number;
  /** The smallest box round the bike. */
  left: number;
  top: number;
  boxWidth: number;
  boxHeight: number;
}

/** Below this alpha (of 255) a pixel is the soft edge or the shadow, not the bike. */
const SOLID_ALPHA = 60;

/** The smallest box round what a depth map's alpha marks as the bike; null when it marks nothing. */
export function maskBox(alpha: Uint8Array, width: number, height: number): MaskBox | null {
  let left = width;
  let right = -1;
  let top = height;
  let bottom = -1;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if ((alpha[y * width + x] ?? 0) < SOLID_ALPHA) continue;
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      bottom = y;
    }
  }
  if (right < left) return null;
  return { width, height, left, top, boxWidth: right - left + 1, boxHeight: bottom - top + 1 };
}
