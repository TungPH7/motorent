/** Where the bike meets the ground, in photo UV (0..1 from the top left). */
export interface Footprint {
  centreX: number;
  halfWidth: number;
  /** The bottom edge of the bike. */
  groundY: number;
}

/** The share of the bike's height, from its bottom, that counts as the footprint (the wheels). */
export const FOOT_BAND = 0.15;
/** Alpha at or above this is the bike (half of 255): soft edges and blur stay out. */
const MASK_THRESHOLD = 128;
const RGBA = 4;
const ALPHA = 3;

function isBike(pixels: Uint8Array, width: number, x: number, y: number): boolean {
  return (pixels[(y * width + x) * RGBA + ALPHA] ?? 0) >= MASK_THRESHOLD;
}

/**
 * Measures the bottom of the mask (alpha of an RGBA image, rows from the top): the ellipse of the
 * shadow or halo is centred under it and as wide as it.
 */
export function footprintFromMask(
  pixels: Uint8Array,
  width: number,
  height: number,
): Footprint | null {
  let top = -1;
  let bottom = -1;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (isBike(pixels, width, x, y)) {
        if (top < 0) top = y;
        bottom = y;
        break;
      }
    }
  }
  if (top < 0) return null;
  const bandRows = Math.max(1, Math.ceil((bottom - top + 1) * FOOT_BAND));
  let left = width;
  let right = -1;
  for (let y = bottom - bandRows + 1; y <= bottom; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (isBike(pixels, width, x, y)) {
        left = Math.min(left, x);
        right = Math.max(right, x);
      }
    }
  }
  return {
    centreX: (left + right + 1) / (2 * width),
    halfWidth: (right - left + 1) / (2 * width),
    groundY: (bottom + 1) / height,
  };
}
