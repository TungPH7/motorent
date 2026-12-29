import { describe, expect, it } from 'vitest';
import { maskBox } from './mask-box';

/** A map of 5 × 4 pixels, solid where listed. */
function map(solid: [number, number][], alpha = 255) {
  const pixels = new Uint8Array(20);
  for (const [x, y] of solid) pixels[y * 5 + x] = alpha;
  return maskBox(pixels, 5, 4);
}

describe('maskBox', () => {
  it('is the smallest box round the bike', () => {
    expect(
      map([
        [1, 2],
        [3, 1],
      ]),
    ).toEqual({
      width: 5,
      height: 4,
      left: 1,
      top: 1,
      boxWidth: 3,
      boxHeight: 2,
    });
  });

  it('passes over the soft edge, and is null when nothing is solid', () => {
    expect(map([[0, 0]], 20)).toBeNull();
    expect(map([])).toBeNull();
  });
});
