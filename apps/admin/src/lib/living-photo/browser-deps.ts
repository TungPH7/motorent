import type * as OrtModule from 'onnxruntime-web';
import webgpuWasmUrl from 'onnxruntime-web/ort-wasm-simd-threaded.asyncify.wasm?url';
import cpuWasmUrl from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url';
import { photosApi } from '~/lib/photos/photos-api';
import type { Backend } from './backend';
import { decodePhoto, encodePng } from './canvas-pixels';
import { createDepthEstimator, createMaskEstimator, type ModelSession } from './estimators';
import { LivingPhotoError } from './living-photo-error';
import type { MakeDepthMapDeps } from './make-depth-map';
import { fetchModel, type ModelProgress } from './model-cache';
import { MODEL_FILES, type ModelRole } from './model-files';

type Ort = typeof OrtModule;

/**
 * One onnxruntime build per backend, loaded only when a map is made (its own chunk, never in A2's
 * main bundle). Each has its own WebAssembly binary, emitted by Vite with A2 (no CDN): the WebGPU
 * build also runs on the processor, but the plain one is half its size.
 */
const RUNTIMES: Record<Backend, { load: () => Promise<Ort>; wasm: string }> = {
  webgpu: { load: () => import('onnxruntime-web/webgpu'), wasm: webgpuWasmUrl },
  wasm: { load: () => import('onnxruntime-web/wasm'), wasm: cpuWasmUrl },
};

const ROLES: readonly ModelRole[] = ['mask', 'depth'];

async function loadRuntime(backend: Backend): Promise<Ort> {
  const runtime = RUNTIMES[backend];
  let ort: Ort;
  try {
    ort = await runtime.load();
  } catch (cause) {
    throw new LivingPhotoError('MODEL_FAILED', { cause });
  }
  // One thread, on the page itself: A2 is not cross-origin isolated (no SharedArrayBuffer for
  // threads), and no proxy worker; the binary comes from A2's own assets, not a CDN.
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.proxy = false;
  // onnxruntime wants an absolute address; Vite gives /assets/… (or a dev server path).
  ort.env.wasm.wasmPaths = { wasm: new URL(runtime.wasm, window.location.href).href };
  return ort;
}

/** Both model files at once; progress is their sum, the total known once both servers said it. */
async function downloadModels(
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
      ROLES.map((role) => fetchModel(MODEL_FILES[role][backend], report(role), either)),
    );
    if (mask === undefined || depth === undefined) throw new LivingPhotoError('MODEL_FAILED');
    return { mask, depth };
  } catch (error) {
    failed.abort();
    throw error;
  }
}

/**
 * A session made for one run and released right after: only one model sits in memory at a time,
 * and nothing stays behind when the maker is closed.
 */
function onnxSession(ort: Ort, model: ArrayBuffer, backend: Backend): ModelSession {
  return {
    async run(input, dims) {
      let session: OrtModule.InferenceSession;
      try {
        session = await ort.InferenceSession.create(new Uint8Array(model), {
          executionProviders: [backend],
          graphOptimizationLevel: 'all',
        });
      } catch (cause) {
        throw new LivingPhotoError('MODEL_FAILED', { cause });
      }
      try {
        const [inputName] = session.inputNames;
        const [outputName] = session.outputNames;
        if (inputName === undefined || outputName === undefined) {
          throw new LivingPhotoError('MODEL_FAILED');
        }
        const outputs = await session.run({ [inputName]: new ort.Tensor('float32', input, dims) });
        const output = outputs[outputName];
        const data = await output?.getData();
        if (output === undefined || !(data instanceof Float32Array)) {
          throw new LivingPhotoError('MODEL_FAILED');
        }
        return { data, dims: output.dims };
      } catch (cause) {
        if (cause instanceof LivingPhotoError) throw cause;
        throw new LivingPhotoError('MODEL_FAILED', { cause });
      } finally {
        // Frees the model's memory; a failure here must not hide the map or the real error.
        await session.release().catch(() => undefined);
      }
    },
  };
}

/**
 * The maker's dependencies in a real browser: loads onnxruntime for `backend`, downloads (or reads
 * from the browser cache) both models with progress, and wires the api. Rejects with the signal's
 * AbortError when cancelled, MODEL_DOWNLOAD_FAILED or MODEL_FAILED otherwise. The wasm binary
 * itself (15–29 MB, cached by the browser for a year) loads with the first model, in the `mask` step.
 */
export async function createBrowserDeps(
  backend: Backend,
  onModelProgress: ModelProgress,
  signal: AbortSignal,
): Promise<MakeDepthMapDeps> {
  signal.throwIfAborted();
  const ort = await loadRuntime(backend);
  signal.throwIfAborted();
  const models = await downloadModels(backend, onModelProgress, signal);
  return {
    readPhoto: (id) => photosApi.readFile(id, 'photo'),
    decode: decodePhoto,
    estimators: {
      mask: createMaskEstimator(onnxSession(ort, models.mask, backend)),
      depth: createDepthEstimator(onnxSession(ort, models.depth, backend)),
    },
    encodePng,
    upload: (id, png) => photosApi.uploadDepth(id, png),
  };
}
