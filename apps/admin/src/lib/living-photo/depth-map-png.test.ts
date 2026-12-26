import { describe, expect, it } from 'vitest';
import { fitLongEdge, packDepthMap } from './depth-map-png';

const CHANNELS = 4;

/** The [R, G, B, A] of one pixel. */
function pixel(pixels: Uint8ClampedArray, index: number): number[] {
  return Array.from(pixels.subarray(index * CHANNELS, (index + 1) * CHANNELS));
}

describe('packDepthMap', () => {
  it('stretches the depth of the bike to the full range and keeps the background clear', () => {
    const pixels = packDepthMap({
      width: 2,
      height: 1,
      depth: new Float32Array([0.2, 0.8]),
      mask: new Float32Array([1, 0]),
    });
    expect(pixel(pixels, 0)).toEqual([255, 255, 255, 255]);
    expect(pixel(pixels, 1)[3]).toBe(0);
  });

  it('measures the range inside the bike only, so the far end of the bike is black', () => {
    const pixels = packDepthMap({
      width: 3,
      height: 1,
      depth: new Float32Array([0.2, 0.6, 0.9]),
      mask: new Float32Array([1, 1, 0]),
    });
    expect(pixel(pixels, 0)).toEqual([0, 0, 0, 255]);
    expect(pixel(pixels, 1)).toEqual([255, 255, 255, 255]);
    expect(pixel(pixels, 2)).toEqual([255, 255, 255, 0]);
  });

  it('keeps the soft edge of the mask in the alpha channel', () => {
    const pixels = packDepthMap({
      width: 2,
      height: 1,
      depth: new Float32Array([0.5, 0.5]),
      mask: new Float32Array([1, 0.5]),
    });
    expect(pixel(pixels, 1)[3]).toBe(128);
  });

  it('refuses maps that do not cover the image', () => {
    expect(() =>
      packDepthMap({
        width: 2,
        height: 2,
        depth: new Float32Array(4),
        mask: new Float32Array(3),
      }),
    ).toThrow(RangeError);
  });
});

describe('fitLongEdge', () => {
  it('scales a large photo down to 1024 px on its long edge, keeping its shape', () => {
    expect(fitLongEdge(1920, 1019)).toEqual({ width: 1024, height: 543 });
    expect(fitLongEdge(1019, 1920)).toEqual({ width: 543, height: 1024 });
  });

  it('keeps a photo that already fits', () => {
    expect(fitLongEdge(800, 600)).toEqual({ width: 800, height: 600 });
  });
});
