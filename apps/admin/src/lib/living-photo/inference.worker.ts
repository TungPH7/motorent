/**
 * The inference worker: runs one model on one photo, off the page's main thread, then answers
 * once. The page ends the worker right after (or on cancel), so the model never outlives its run.
 * It fetches nothing but onnxruntime's own code and wasm (A2's assets): the page sends the model.
 */
import type * as OrtModule from 'onnxruntime-web';
import webgpuWasmUrl from 'onnxruntime-web/ort-wasm-simd-threaded.asyncify.wasm?url';
import cpuWasmUrl from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url';
import type { Backend } from './backend';
import {
  createDepthEstimator,
  createMaskEstimator,
  type Estimator,
  type ModelSession,
} from './estimators';
import { failureOf, type InferenceRequest, type InferenceResponse } from './inference-protocol';
import { LivingPhotoError } from './living-photo-error';
import type { ModelRole } from './model-files';

type Ort = typeof OrtModule;

/**
 * One onnxruntime build per backend, loaded by this worker only (its own chunks, never in A2's
 * main bundle). Each has its own WebAssembly binary, emitted by Vite with A2 (no CDN): the WebGPU
 * build also runs on the processor, but the plain one is half its size.
 */
const RUNTIMES: Record<Backend, { load: () => Promise<Ort>; wasm: string }> = {
  webgpu: { load: () => import('onnxruntime-web/webgpu'), wasm: webgpuWasmUrl },
  wasm: { load: () => import('onnxruntime-web/wasm'), wasm: cpuWasmUrl },
};

const ESTIMATORS: Record<ModelRole, (session: ModelSession, backend: Backend) => Estimator> = {
  mask: createMaskEstimator,
  depth: (session) => createDepthEstimator(session),
};

async function loadRuntime(backend: Backend): Promise<Ort> {
  const runtime = RUNTIMES[backend];
  let ort: Ort;
  try {
    ort = await runtime.load();
  } catch (cause) {
    throw new LivingPhotoError('MODEL_FAILED', { cause });
  }
  // One thread, in this worker: A2 is not cross-origin isolated (no SharedArrayBuffer for
  // threads), and onnxruntime's own proxy worker is not needed since this is already a worker.
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.proxy = false;
  // onnxruntime wants an absolute address; Vite gives /assets/… (or a dev server path).
  ort.env.wasm.wasmPaths = { wasm: new URL(runtime.wasm, self.location.href).href };
  return ort;
}

/** A session made for its one run and released right after. */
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
      } finally {
        // A failure here must not hide the map or the real error; the worker ends anyway.
        await session.release().catch(() => undefined);
      }
    },
  };
}

/**
 * Logs why a model could not run, in this worker's console (DevTools shows it): the page only gets
 * a code, and the cause (a WebGPU limit, an out-of-memory heap) is what tells the next step.
 */
function logFailure(request: InferenceRequest, error: unknown): void {
  const cause = error instanceof Error ? error.cause : undefined;
  console.error(
    `Living photo: the ${request.role} model failed on ${request.backend}.`,
    error,
    ...(cause === undefined ? [] : [cause]),
  );
}

/** Sends the one answer; the map's buffer moves back to the page instead of being copied. */
function answer(response: InferenceResponse): void {
  const transfer =
    response.ok && response.map.buffer instanceof ArrayBuffer ? [response.map.buffer] : [];
  self.postMessage(response, { transfer });
}

async function run(request: InferenceRequest): Promise<void> {
  try {
    const ort = await loadRuntime(request.backend);
    const session = onnxSession(ort, request.model, request.backend);
    const map = await ESTIMATORS[request.role](session, request.backend).run(request.image);
    answer({ ok: true, map });
  } catch (error) {
    logFailure(request, error);
    answer(failureOf(error));
  }
}

self.addEventListener(
  'message',
  (event: MessageEvent<InferenceRequest>) => {
    void run(event.data);
  },
  { once: true },
);
