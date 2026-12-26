import { DEPTH_MAP_MAX_EDGE_PX } from '@motorent/contracts/photos';
import { describe, expect, it, vi } from 'vitest';
import { photoFixture } from '~/testing/msw/handlers';
import type { Estimator } from './estimators';
import { LivingPhotoError } from './living-photo-error';
import { makeDepthMap, type MakeDepthMapDeps, type MakeStep } from './make-depth-map';

const PHOTO_ID = 'photo-model-1';
const WIDTH = 4;
const HEIGHT = 2;
const PIXELS = WIDTH * HEIGHT;
const SAVED = photoFixture({ id: PHOTO_ID, ownerType: 'BIKE_MODEL', kind: 'BIKE_MODEL' });

function estimator(map: () => Float32Array) {
  return { run: vi.fn<Estimator['run']>(() => Promise.resolve(map())) };
}

function fakeDeps() {
  const photoBlob = new Blob(['jpeg'], { type: 'image/jpeg' });
  const png = new Blob(['png'], { type: 'image/png' });
  const image: ImageData = {
    width: WIDTH,
    height: HEIGHT,
    data: new Uint8ClampedArray(PIXELS * 4),
    colorSpace: 'srgb',
  };
  const deps = {
    readPhoto: vi.fn((_id: string) => Promise.resolve(photoBlob)),
    decode: vi.fn((_blob: Blob, _maxEdge: number) => Promise.resolve(image)),
    estimators: {
      mask: estimator(() => new Float32Array(PIXELS).fill(1)),
      depth: estimator(() => new Float32Array(PIXELS).fill(0.5)),
    },
    encodePng: vi.fn((_pixels: Uint8ClampedArray, _width: number, _height: number) =>
      Promise.resolve(png),
    ),
    upload: vi.fn((_id: string, _png: Blob) => Promise.resolve(SAVED)),
  } satisfies MakeDepthMapDeps;
  return { deps, photoBlob, png, image };
}

const live = () => new AbortController().signal;

describe('makeDepthMap', () => {
  it('reads the photo, finds the bike, measures depth, then saves, in that order', async () => {
    const { deps } = fakeDeps();
    const steps: MakeStep[] = [];

    const saved = await makeDepthMap(PHOTO_ID, deps, (step) => steps.push(step), live());

    expect(steps).toEqual(['reading', 'mask', 'depth', 'saving']);
    expect(saved).toBe(SAVED);
    expect(deps.readPhoto).toHaveBeenCalledWith(PHOTO_ID);
  });

  it('scales the photo to the depth map size limit before the models see it', async () => {
    const { deps, photoBlob, image } = fakeDeps();

    await makeDepthMap(PHOTO_ID, deps, () => undefined, live());

    expect(deps.decode).toHaveBeenCalledWith(photoBlob, DEPTH_MAP_MAX_EDGE_PX);
    expect(DEPTH_MAP_MAX_EDGE_PX).toBe(1024);
    expect(deps.estimators.mask.run).toHaveBeenCalledWith(image);
    expect(deps.estimators.depth.run).toHaveBeenCalledWith(image);
  });

  it('uploads the PNG the encoder made from the packed pixels', async () => {
    const { deps, png } = fakeDeps();

    await makeDepthMap(PHOTO_ID, deps, () => undefined, live());

    const [pixels, width, height] = deps.encodePng.mock.calls[0] ?? [];
    expect(pixels).toHaveLength(PIXELS * 4);
    expect([width, height]).toEqual([WIDTH, HEIGHT]);
    expect(deps.upload).toHaveBeenCalledWith(PHOTO_ID, png);
  });

  it('stops when cancelled between finding the bike and measuring depth, and uploads nothing', async () => {
    const { deps } = fakeDeps();
    const controller = new AbortController();
    deps.estimators.mask.run.mockImplementation(() => {
      controller.abort();
      return Promise.resolve(new Float32Array(PIXELS).fill(1));
    });

    const run = makeDepthMap(PHOTO_ID, deps, () => undefined, controller.signal);

    await expect(run).rejects.toMatchObject({ name: 'AbortError' });
    expect(deps.estimators.depth.run).not.toHaveBeenCalled();
    expect(deps.upload).not.toHaveBeenCalled();
  });

  it('does not start when already cancelled', async () => {
    const { deps } = fakeDeps();
    const controller = new AbortController();
    controller.abort();
    const steps: MakeStep[] = [];

    await expect(
      makeDepthMap(PHOTO_ID, deps, (step) => steps.push(step), controller.signal),
    ).rejects.toMatchObject({ name: 'AbortError' });
    expect(steps).toEqual([]);
    expect(deps.readPhoto).not.toHaveBeenCalled();
  });

  it('refuses to save a map without a bike, which would hide the whole photo in dark mode', async () => {
    const { deps } = fakeDeps();
    deps.estimators.mask.run.mockResolvedValue(new Float32Array(PIXELS).fill(0.1));

    const error = await makeDepthMap(PHOTO_ID, deps, () => undefined, live()).catch(
      (e: unknown) => e,
    );

    expect(error).toBeInstanceOf(LivingPhotoError);
    expect(error).toMatchObject({ code: 'SUBJECT_NOT_FOUND' });
    expect(deps.upload).not.toHaveBeenCalled();
  });
});
