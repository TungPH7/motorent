import { describe, expect, it } from 'vitest';
import { coverUv } from './cover-fit';

const PHOTO = { width: 1920, height: 1019 };

describe('coverUv', () => {
  it('crops the sides of a wide photo in a narrower frame, centred', () => {
    const { scale, offset } = coverUv({ width: 400, height: 300 }, PHOTO);
    const expected = 400 / 300 / (1920 / 1019);
    expect(scale[1]).toBe(1);
    expect(scale[0]).toBeCloseTo(expected, 10);
    expect(offset[0]).toBeCloseTo((1 - expected) / 2, 10);
    expect(offset[1]).toBe(0);
  });

  it('crops the top and bottom in a wider frame, centred', () => {
    const { scale, offset } = coverUv({ width: 1000, height: 300 }, PHOTO);
    const expected = 1920 / 1019 / (1000 / 300);
    expect(scale[0]).toBe(1);
    expect(scale[1]).toBeCloseTo(expected, 10);
    expect(offset[0]).toBe(0);
    expect(offset[1]).toBeCloseTo((1 - expected) / 2, 10);
  });

  it('shows the whole photo in a frame of the same ratio', () => {
    expect(coverUv({ width: 960, height: 509.5 }, PHOTO)).toEqual({
      scale: [1, 1],
      offset: [0, 0],
    });
  });

  it('shows the whole photo while a size is unknown', () => {
    expect(coverUv({ width: 0, height: 300 }, PHOTO)).toEqual({ scale: [1, 1], offset: [0, 0] });
    expect(coverUv({ width: 400, height: 300 }, { width: 0, height: 0 })).toEqual({
      scale: [1, 1],
      offset: [0, 0],
    });
  });
});
