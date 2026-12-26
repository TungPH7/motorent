import { photosApi } from '~/lib/photos/photos-api';
import type { Backend } from './backend';
import { decodePhoto, encodePng } from './canvas-pixels';
import type { Estimator } from './estimators';
import { createWorkerEstimator, type WorkerLike } from './inference-protocol';
import { LivingPhotoError } from './living-photo-error';
import type { MakeDepthMapDeps } from './make-depth-map';
import { fetchModel, type ModelProgress } from './model-cache';
import { MODEL_FILES, type ModelRole } from './model-files';

/**
 * A fresh inference worker. Vite bundles it as its own module chunk, with onnxruntime inside, so
 * nothing of onnxruntime reaches A2's main bundle. Left unnamed on purpose: onnxruntime treats a
 * worker named `ort-wasm-proxy-worker` or `em-pthread…` as one of its own.
 */
const spawnInferenceWorker = (): WorkerLike =>
  new Worker(new URL('./inference.worker.ts', import.meta.url), { type: 'module' });

/** What the maker reaches beyond the page: inference workers and model files (fakes in tests). */
export interface ModelIo {
  spawn: () => WorkerLike;
  fetchModel: (url: string, onProgress: ModelProgress, signal: AbortSignal) => Promise<ArrayBuffer>;
}

const BROWSER_IO: ModelIo = { spawn: spawnInferenceWorker, fetchModel };

const ROLES: readonly ModelRole[] = ['mask', 'depth'];

/** Both model files at once; progress is their sum, the total known once both servers said it. */
async function downloadModels(
  io: ModelIo,
  backend: Backend,
  onProgress: ModelProgress,
  signal: AbortSignal,
): Promise<Record<ModelRole, ArrayBuffer>> {
  const loaded = new Map<ModelRole, number>();
  const totals = new Map<ModelRole, number | null>();
  const sum = (values: Iterable<number | null>) =>
    [...values].reduce<number>((total, value) => total + (value ?? 0), 0);
  const report = (role: ModelRole) => (bytes: number, total: number | null) => {
    loaded.set(role, bytes);
    totals.set(role, total);
    const known = ROLES.every((each) => typeof totals.get(each) === 'number');
    onProgress(sum(loaded.values()), known ? sum(totals.values()) : null);
  };

  // A failed file stops the other one too, instead of downloading 100 MB for nothing.
  const failed = new AbortController();
  const either = AbortSignal.any([signal, failed.signal]);
  try {
    const [mask, depth] = await Promise.all(
      ROLES.map((role) => io.fetchModel(MODEL_FILES[role][backend], report(role), either)),
    );
    if (mask === undefined || depth === undefined) throw new LivingPhotoError('MODEL_FAILED');
    return { mask, depth };
  } catch (error) {
    failed.abort();
    throw error;
  }
}

/**
 * A role's model, run in its worker. On WebGPU, a model that cannot be loaded or run there
 * (MODEL_FAILED: a GPU limit, a lost device, an unexpected output) runs once more on WebAssembly,
 * with that role's own file, downloaded (or read from the cache) with progress. A cancel or a
 * WebAssembly failure ends the run as it is.
 */
function roleEstimator(
  io: ModelIo,
  role: ModelRole,
  backend: Backend,
  model: ArrayBuffer,
  onModelProgress: ModelProgress,
  signal: AbortSignal,
): Estimator {
  const first = createWorkerEstimator(io.spawn, { role, backend, model }, signal);
  if (backend === 'wasm') return first;
  return {
    async run(image) {
      try {
        return await first.run(image);
      } catch (error) {
        if (!(error instanceof LivingPhotoError) || error.code !== 'MODEL_FAILED') throw error;
        const wasmModel = await io.fetchModel(MODEL_FILES[role].wasm, onModelProgress, signal);
        const fallback = { role, backend: 'wasm' as const, model: wasmModel };
        return createWorkerEstimator(io.spawn, fallback, signal).run(image);
      }
    },
  };
}

/**
 * The maker's dependencies in a real browser: downloads (or reads from the browser cache) both
 * models with progress, on the page, and wires the api. Each model then runs in its own worker
 * (`inference.worker.ts`), so the page stays responsive during inference; on WebGPU, a model that
 * fails there runs again on WebAssembly (its file then downloads, reporting progress again).
 * - Pass makeDepthMap the same `signal`: a cancel then also ends the running worker at once.
 * - One map per call: each model moves into its worker. Call again for the next photo.
 * Rejects with the signal's AbortError when cancelled, else MODEL_DOWNLOAD_FAILED; the estimators
 * reject with MODEL_FAILED (or the AbortError). The wasm binary (15–29 MB, cached by the browser
 * for a year) loads in each worker with its model, inside the `mask` and `depth` steps.
 */
export async function createBrowserDeps(
  backend: Backend,
  onModelProgress: ModelProgress,
  signal: AbortSignal,
  io: ModelIo = BROWSER_IO,
): Promise<MakeDepthMapDeps> {
  signal.throwIfAborted();
  const models = await downloadModels(io, backend, onModelProgress, signal);
  const estimator = (role: ModelRole) =>
    roleEstimator(io, role, backend, models[role], onModelProgress, signal);
  return {
    readPhoto: (id) => photosApi.readFile(id, 'photo'),
    decode: decodePhoto,
    estimators: { mask: estimator('mask'), depth: estimator('depth') },
    encodePng,
    upload: (id, png) => photosApi.uploadDepth(id, png),
  };
}
