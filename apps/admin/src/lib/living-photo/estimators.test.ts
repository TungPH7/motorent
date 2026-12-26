import { describe, expect, it, vi } from 'vitest';
import { createDepthEstimator, createMaskEstimator, type ModelSession } from './estimators';
import { LivingPhotoError } from './living-photo-error';

/** A 2×1 photo: the models only see its size here, their answers are made up. */
const PHOTO: ImageData = {
  width: 2,
  height: 1,
  data: new Uint8ClampedArray(2 * 4),
  colorSpace: 'srgb',
};

/** A square map whose left half holds `left` and right half `right`. */
function halves(size: number, left: number, right: number): Float32Array {
  const map = new Float32Array(size * size);
  for (let i = 0; i < map.length; i += 1) map[i] = i % size < size / 2 ? left : right;
  return map;
}

function session(data: Float32Array, dims: readonly number[]) {
  return { run: vi.fn<ModelSession['run']>(() => Promise.resolve({ data, dims })) };
}

describe('createMaskEstimator', () => {
  it.each([
    ['webgpu', 1024],
    ['wasm', 512],
  ] as const)(
    'feeds the %s mask file its %i px square and turns the logits into a 0..1 mask of the photo size',
    async (backend, MASK_SIZE) => {
      const model = session(halves(MASK_SIZE, 20, -20), [1, 1, MASK_SIZE, MASK_SIZE]);

      const mask = await createMaskEstimator(model, backend).run(PHOTO);

      const [input, dims] = model.run.mock.calls[0] ?? [];
      expect(dims).toEqual([1, 3, MASK_SIZE, MASK_SIZE]);
      expect(input).toHaveLength(3 * MASK_SIZE * MASK_SIZE);
      expect(mask).toHaveLength(2);
      expect(mask[0]).toBeCloseTo(1);
      expect(mask[1]).toBeCloseTo(0);
    },
  );
});

describe('createDepthEstimator', () => {
  it('feeds a 518 px square and stretches depth to 0..1 with the near side at 1', async () => {
    const DEPTH_SIZE = 518;
    const model = session(halves(DEPTH_SIZE, 2, 10), [1, DEPTH_SIZE, DEPTH_SIZE]);

    const depth = await createDepthEstimator(model).run(PHOTO);

    const [input, dims] = model.run.mock.calls[0] ?? [];
    expect(dims).toEqual([1, 3, DEPTH_SIZE, DEPTH_SIZE]);
    expect(input).toHaveLength(3 * DEPTH_SIZE * DEPTH_SIZE);
    expect(Array.from(depth)).toEqual([0, 1]);
  });

  it('fails with MODEL_FAILED when the model answers with a map of the wrong size', async () => {
    const model = session(new Float32Array(10), [1, 518, 518]);
    const error = await createDepthEstimator(model)
      .run(PHOTO)
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(LivingPhotoError);
    expect(error).toMatchObject({ code: 'MODEL_FAILED' });
  });
});
