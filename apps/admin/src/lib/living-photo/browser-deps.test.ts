import { describe, expect, it, vi } from 'vitest';
import { photoFixture } from '~/testing/msw/handlers';
import type { Backend } from './backend';
import { createBrowserDeps, type ModelIo } from './browser-deps';
import type { InferenceRequest, WorkerLike } from './inference-protocol';
import { LivingPhotoError } from './living-photo-error';
import { makeDepthMap, type MakeDepthMapDeps, type MakeStep } from './make-depth-map';
import { MODEL_FILES, type ModelRole } from './model-files';

const WIDTH = 4;
const HEIGHT = 2;
const PIXELS = WIDTH * HEIGHT;
const IMAGE: ImageData = {
  width: WIDTH,
  height: HEIGHT,
  data: new Uint8ClampedArray(PIXELS * 4),
  colorSpace: 'srgb',
};
const SAVED = photoFixture({ id: 'photo-7', ownerType: 'BIKE_MODEL', kind: 'BIKE_MODEL' });
/** Each fake model file is as many bytes as its URL is long, so a test can tell them apart. */
const sizeOf = (url: string) => url.length;

type Run = `${ModelRole}/${Backend}`;

/** A worker that answers each request at once: a map, or MODEL_FAILED for the runs that fail. */
class FakeWorker extends EventTarget implements WorkerLike {
  constructor(
    private readonly failing: ReadonlySet<Run>,
    private readonly runs: Run[],
    private readonly onRun: (run: Run) => void,
  ) {
    super();
  }

  postMessage(message: InferenceRequest): void {
    const run: Run = `${message.role}/${message.backend}`;
    this.runs.push(run);
    this.onRun(run);
    const data = this.failing.has(run)
      ? { ok: false, code: 'MODEL_FAILED', detail: 'Too many storage buffers in shader' }
      : { ok: true, map: new Float32Array(PIXELS).fill(message.role === 'mask' ? 1 : 0.5) };
    queueMicrotask(() => this.dispatchEvent(new MessageEvent('message', { data })));
  }

  terminate(): void {}
}

function setUp(failing: Run[] = [], onRun: (run: Run) => void = () => undefined) {
  const runs: Run[] = [];
  const fetched: string[] = [];
  const progress: [number, number | null][] = [];
  const io: ModelIo = {
    spawn: () => new FakeWorker(new Set(failing), runs, onRun),
    fetchModel: (url, onProgress) => {
      fetched.push(url);
      onProgress(sizeOf(url), sizeOf(url));
      return Promise.resolve(new ArrayBuffer(sizeOf(url)));
    },
  };
  const upload = vi.fn((_id: string, _png: Blob) => Promise.resolve(SAVED));
  const make = async (backend: Backend, signal = new AbortController().signal) => {
    const deps = await createBrowserDeps(
      backend,
      (loaded, total) => progress.push([loaded, total]),
      signal,
      io,
    );
    const page: MakeDepthMapDeps = {
      ...deps,
      readPhoto: () => Promise.resolve(new Blob(['jpeg'], { type: 'image/jpeg' })),
      decode: () => Promise.resolve(IMAGE),
      encodePng: () => Promise.resolve(new Blob(['png'], { type: 'image/png' })),
      upload,
    };
    const steps: MakeStep[] = [];
    const saved = await makeDepthMap('photo-7', page, (step) => steps.push(step), signal);
    return { saved, steps };
  };
  return { runs, fetched, progress, upload, make };
}

describe('createBrowserDeps', () => {
  it('runs both models on the backend it was given', async () => {
    const { runs, fetched, make } = setUp();
    await expect(make('webgpu')).resolves.toMatchObject({ saved: SAVED });
    expect(runs).toEqual(['mask/webgpu', 'depth/webgpu']);
    expect(fetched).toEqual([MODEL_FILES.mask.webgpu, MODEL_FILES.depth.webgpu]);
  });

  it('runs a model again on WebAssembly when WebGPU fails it, downloading its file with progress', async () => {
    const { runs, fetched, progress, upload, make } = setUp(['mask/webgpu']);

    const { saved, steps } = await make('webgpu');

    expect(saved).toBe(SAVED);
    expect(upload).toHaveBeenCalledTimes(1);
    expect(steps).toEqual(['reading', 'mask', 'depth', 'saving']);
    expect(runs).toEqual(['mask/webgpu', 'mask/wasm', 'depth/webgpu']);
    expect(fetched).toEqual([
      MODEL_FILES.mask.webgpu,
      MODEL_FILES.depth.webgpu,
      MODEL_FILES.mask.wasm,
    ]);
    // The extra file reports its own progress, as the first download did.
    const wasmSize = sizeOf(MODEL_FILES.mask.wasm);
    expect(progress.at(-1)).toEqual([wasmSize, wasmSize]);
  });

  it('falls back the same way for the depth model', async () => {
    const { runs, fetched, make } = setUp(['depth/webgpu']);
    await expect(make('webgpu')).resolves.toMatchObject({ saved: SAVED });
    expect(runs).toEqual(['mask/webgpu', 'depth/webgpu', 'depth/wasm']);
    expect(fetched.at(-1)).toBe(MODEL_FILES.depth.wasm);
  });

  it('gives up with MODEL_FAILED when WebAssembly fails too, and saves nothing', async () => {
    const { runs, upload, make } = setUp(['mask/webgpu', 'mask/wasm']);
    const error = await make('webgpu').catch((e: unknown) => e);
    expect(error).toBeInstanceOf(LivingPhotoError);
    expect(error).toMatchObject({ code: 'MODEL_FAILED' });
    expect(runs).toEqual(['mask/webgpu', 'mask/wasm']);
    expect(upload).not.toHaveBeenCalled();
  });

  it('does not try again when it already ran on WebAssembly', async () => {
    const { runs, fetched, make } = setUp(['mask/wasm']);
    await expect(make('wasm')).rejects.toMatchObject({ code: 'MODEL_FAILED' });
    expect(runs).toEqual(['mask/wasm']);
    expect(fetched).toEqual([MODEL_FILES.mask.wasm, MODEL_FILES.depth.wasm]);
  });

  it('does not fall back when the owner cancels while WebGPU runs', async () => {
    const run = new AbortController();
    const { runs, fetched, upload, make } = setUp([], (each) => {
      if (each === 'mask/webgpu') run.abort();
    });
    const error = await make('webgpu', run.signal).catch((e: unknown) => e);
    expect(error).toHaveProperty('name', 'AbortError');
    expect(runs).toEqual(['mask/webgpu']);
    expect(fetched).not.toContain(MODEL_FILES.mask.wasm);
    expect(upload).not.toHaveBeenCalled();
  });
});
