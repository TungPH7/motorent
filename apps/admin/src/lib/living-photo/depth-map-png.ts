import { DEPTH_MAP_MAX_EDGE_PX } from '@motorent/contracts/photos';
import type { Size } from './tensors';

/** A pixel belongs to the bike from this mask value on. */
export const MASK_THRESHOLD = 0.5;

const RGBA = 4;
const MAX_CHANNEL = 255;

export interface DepthMapInput {
  width: number;
  height: number;
  /** 0..1, near = 1, one value per pixel. */
  depth: Float32Array;
  /** 0..1, bike = 1, one value per pixel. */
  mask: Float32Array;
}

const unit = (value: number) => (Number.isFinite(value) ? Math.min(Math.max(value, 0), 1) : 0);

/** The share of pixels that belong to the bike. */
export function subjectShare(mask: Float32Array): number {
  if (mask.length === 0) return 0;
  let inside = 0;
  for (const value of mask) if (value >= MASK_THRESHOLD) inside += 1;
  return inside / mask.length;
}

/**
 * The depth map as RGBA pixels (the format of the site's renderer): R = G = B = depth stretched over
 * the bike alone (mask ≥ 0.5), so the bike uses the whole 0..255 range and its nearest point is
 * white; A = mask × 255, soft at the edge. Without any bike pixel the whole photo sets the range.
 */
export function packDepthMap({
  width,
  height,
  depth,
  mask,
}: DepthMapInput): Uint8ClampedArray<ArrayBuffer> {
  const count = width * height;
  if (depth.length !== count || mask.length !== count) {
    throw new RangeError(`A ${width}×${height} depth map needs ${count} depth and mask values.`);
  }

  const hasSubject = subjectShare(mask) > 0;
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  depth.forEach((value, index) => {
    if (hasSubject && (mask[index] ?? 0) < MASK_THRESHOLD) return;
    min = Math.min(min, unit(value));
    max = Math.max(max, unit(value));
  });
  const range = max - min;
  // A flat range (one bike pixel, or a flat depth) counts as all near, not as all far.
  const stretched = (value: number) =>
    range > 0 ? unit((value - min) / range) : value >= max ? 1 : 0;

  const pixels = new Uint8ClampedArray(count * RGBA);
  for (let index = 0; index < count; index += 1) {
    const level = Math.round(stretched(unit(depth[index] ?? 0)) * MAX_CHANNEL);
    const offset = index * RGBA;
    pixels[offset] = level;
    pixels[offset + 1] = level;
    pixels[offset + 2] = level;
    pixels[offset + 3] = Math.round(unit(mask[index] ?? 0) * MAX_CHANNEL);
  }
  return pixels;
}

/** The size of the map: the photo scaled down (never up) so its long edge fits `maxEdge`. */
export function fitLongEdge(width: number, height: number, maxEdge = DEPTH_MAP_MAX_EDGE_PX): Size {
  const scale = Math.min(1, maxEdge / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}
