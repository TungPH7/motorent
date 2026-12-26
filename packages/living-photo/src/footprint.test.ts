import { describe, expect, it } from 'vitest';
import { FOOT_BAND, footprintFromMask } from './footprint';

/** An RGBA image of `width × height` with alpha 255 where `inside(x, y)`. */
function maskImage(width: number, height: number, inside: (x: number, y: number) => boolean) {
  const pixels = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      pixels[(y * width + x) * 4 + 3] = inside(x, y) ? 255 : 0;
    }
  }
  return pixels;
}

describe('footprintFromMask', () => {
  it('is null when nothing is masked', () => {
    expect(
      footprintFromMask(
        maskImage(10, 10, () => false),
        10,
        10,
      ),
    ).toBeNull();
  });

  it('measures the bottom of the shape: its centre, half width and ground line', () => {
    // A 100×50 image; the shape spans rows 10..39; its bottom band (two wheels) spans x 20..79.
    const pixels = maskImage(100, 50, (x, y) => {
      if (y < 10 || y > 39) return false;
      if (y >= 34) return (x >= 20 && x <= 29) || (x >= 70 && x <= 79);
      return x >= 30 && x <= 69;
    });
    expect(FOOT_BAND).toBeGreaterThan(0);
    expect(footprintFromMask(pixels, 100, 50)).toEqual({
      centreX: 0.5,
      halfWidth: 0.3,
      groundY: 40 / 50,
    });
  });

  it('ignores faint alpha (soft edges, blur)', () => {
    const pixels = maskImage(10, 10, (x, y) => x === 5 && y === 5);
    pixels[3] = 60;
    expect(footprintFromMask(pixels, 10, 10)).toEqual({
      centreX: 0.55,
      halfWidth: 0.05,
      groundY: 0.6,
    });
  });
});
