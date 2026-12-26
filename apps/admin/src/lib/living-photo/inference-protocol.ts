import type { Backend } from './backend';
import type { Estimator } from './estimators';
import {
  isLivingPhotoErrorCode,
  LivingPhotoError,
  type LivingPhotoErrorCode,
} from './living-photo-error';
import type { ModelRole } from './model-files';

/**
 * What the page asks the inference worker: run one model on one photo. The model bytes move to
 * the worker (transferred, not copied); the photo is copied, as both models read it.
 */
export interface InferenceRequest {
  role: ModelRole;
  backend: Backend;
  model: ArrayBuffer;
  image: ImageData;
}

/** The worker's one answer: the map (moved back), or a failure code and its detail for the console. */
export type InferenceResponse =
  { ok: true; map: Float32Array } | { ok: false; code: LivingPhotoErrorCode; detail: string };

/** The part of a Worker the page uses (a fake in tests). */
export interface WorkerLike {
  postMessage(message: InferenceRequest, transfer: Transferable[]): void;
  addEventListener(
    type: 'message' | 'error' | 'messageerror',
    listener: (event: Event) => void,
  ): void;
  terminate(): void;
}

/** The answer the worker sends for an error: its own code if it has one, else MODEL_FAILED. */
export function failureOf(error: unknown): InferenceResponse {
  const code = error instanceof LivingPhotoError ? error.code : 'MODEL_FAILED';
  return { ok: false, code, detail: String(error) };
}

/** Whether a message from the worker is an answer this build understands. */
function isInferenceResponse(data: unknown): data is InferenceResponse {
  if (typeof data !== 'object' || data === null || !('ok' in data)) return false;
  if (data.ok === true) return 'map' in data && data.map instanceof Float32Array;
  return data.ok === false && 'code' in data && isLivingPhotoErrorCode(data.code);
}

/** The signal's reason as an Error (an AbortError unless the caller gave another one). */
function abortReason(signal: AbortSignal): Error {
  return signal.reason instanceof Error
    ? signal.reason
    : new DOMException('The living photo was cancelled.', 'AbortError');
}

/**
 * Runs one request in a fresh worker and ends the worker as soon as it answers, fails or the
 * signal aborts: a cancel stops inference at once, and the model's memory goes with the worker.
 */
function runInWorker(
  spawn: () => WorkerLike,
  request: InferenceRequest,
  signal: AbortSignal,
): Promise<Float32Array> {
  if (signal.aborted) return Promise.reject(abortReason(signal));
  return new Promise<Float32Array>((resolve, reject) => {
    const worker = spawn();
    let settled = false;
    /** The first outcome wins; the worker ends with it and anything it sends later is ignored. */
    const settle = (outcome: () => void) => {
      if (settled) return;
      settled = true;
      signal.removeEventListener('abort', onAbort);
      worker.terminate();
      outcome();
    };
    const onAbort = () => settle(() => reject(abortReason(signal)));
    const onFailure = (cause: unknown) =>
      settle(() => reject(new LivingPhotoError('MODEL_FAILED', { cause })));

    signal.addEventListener('abort', onAbort, { once: true });
    worker.addEventListener('message', (event) => {
      const data: unknown = event instanceof MessageEvent ? event.data : undefined;
      if (!isInferenceResponse(data)) {
        onFailure(data);
      } else if (data.ok) {
        settle(() => resolve(data.map));
      } else {
        settle(() => reject(new LivingPhotoError(data.code, { cause: data.detail })));
      }
    });
    worker.addEventListener('error', onFailure);
    worker.addEventListener('messageerror', onFailure);
    try {
      worker.postMessage(request, [request.model]);
    } catch (cause) {
      // The model was already moved to an earlier worker: these deps make one map.
      onFailure(cause);
    }
  });
}

/**
 * An estimator whose model runs in its own worker (the page stays responsive, and "Hủy" works
 * during inference). One run per estimator: its model moves to the worker.
 */
export function createWorkerEstimator(
  spawn: () => WorkerLike,
  task: { role: ModelRole; backend: Backend; model: ArrayBuffer },
  signal: AbortSignal,
): Estimator {
  return { run: (image) => runInWorker(spawn, { ...task, image }, signal) };
}
