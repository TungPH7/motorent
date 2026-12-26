import { describe, expect, it } from 'vitest';
import { resizeMap, toChwTensor } from './tensors';

const RED = [255, 0, 0, 255];
const BLUE = [0, 0, 255, 255];
const ZERO_MEAN = [0, 0, 0] as const;
const UNIT_STD = [1, 1, 1] as const;

/** An ImageData as the canvas gives it (jsdom has no canvas). */
function image(width: number, height: number, pixels: number[][]): ImageData {
  return { width, height, data: new Uint8ClampedArray(pixels.flat()), colorSpace: 'srgb' };
}

describe('toChwTensor', () => {
  it('lays the red, green and blue planes one after the other, scaled to 0..1', () => {
    const tensor = toChwTensor(
      image(2, 1, [RED, BLUE]),
      { width: 2, height: 1 },
      ZERO_MEAN,
      UNIT_STD,
    );
    expect(Array.from(tensor)).toEqual([1, 0, 0, 0, 0, 1]);
  });

  it('normalises each channel with its own mean and deviation', () => {
    const grey = image(1, 1, [[51, 102, 204, 255]]);
    const [red, green, blue] = toChwTensor(
      grey,
      { width: 1, height: 1 },
      [0.2, 0.2, 0.2],
      [0.5, 0.5, 0.5],
    );
    expect(red).toBeCloseTo(0);
    expect(green).toBeCloseTo(0.4);
    expect(blue).toBeCloseTo(1.2);
  });

  it('resizes to the model input with bilinear sampling', () => {
    const tensor = toChwTensor(
      image(2, 1, [RED, BLUE]),
      { width: 4, height: 1 },
      ZERO_MEAN,
      UNIT_STD,
    );
    expect(Array.from(tensor.subarray(0, 4))).toEqual([1, 0.75, 0.25, 0]);
    expect(Array.from(tensor.subarray(8, 12))).toEqual([0, 0.25, 0.75, 1]);
  });
});

describe('resizeMap', () => {
  it('scales a one-channel map back to the photo size with bilinear sampling', () => {
    const map = resizeMap(
      new Float32Array([0, 1]),
      { width: 2, height: 1 },
      { width: 4, height: 1 },
    );
    expect(Array.from(map)).toEqual([0, 0.25, 0.75, 1]);
  });

  it('keeps a map of the same size as it is', () => {
    const source = new Float32Array([0.1, 0.2, 0.3, 0.4]);
    const map = resizeMap(source, { width: 2, height: 2 }, { width: 2, height: 2 });
    expect(Array.from(map)).toEqual(Array.from(source));
  });
});
