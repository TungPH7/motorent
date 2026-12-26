import { describe, expect, it, vi } from 'vitest';
import {
  createWorkerEstimator,
  failureOf,
  type InferenceRequest,
  type WorkerLike,
} from './inference-protocol';
import { LivingPhotoError } from './living-photo-error';

/** A Worker that records what it was sent and answers when the test says so. */
class FakeWorker extends EventTarget implements WorkerLike {
  readonly posted: { message: InferenceRequest; transfer: Transferable[] }[] = [];
  terminations = 0;

  postMessage(message: InferenceRequest, transfer: Transferable[]): void {
    this.posted.push({ message, transfer });
  }

  terminate(): void {
    this.terminations += 1;
  }

  reply(data: unknown): void {
    this.dispatchEvent(new MessageEvent('message', { data }));
  }

  crash(): void {
    this.dispatchEvent(new Event('error'));
  }
}

const PHOTO: ImageData = {
  width: 2,
  height: 1,
  data: new Uint8ClampedArray(2 * 4),
  colorSpace: 'srgb',
};

function setUp(signal: AbortSignal = new AbortController().signal) {
  const worker = new FakeWorker();
  const spawn = vi.fn(() => worker);
  const model = new ArrayBuffer(8);
  const estimator = createWorkerEstimator(
    spawn,
    { role: 'mask', backend: 'webgpu', model },
    signal,
  );
  return { worker, spawn, model, estimator };
}

describe('createWorkerEstimator', () => {
  it('sends the role, backend, model and photo, moving the model instead of copying it', async () => {
    const { worker, model, estimator } = setUp();
    const map = new Float32Array([0.25, 0.75]);

    const run = estimator.run(PHOTO);
    worker.reply({ ok: true, map });

    await expect(run).resolves.toBe(map);
    expect(worker.posted).toEqual([
      { message: { role: 'mask', backend: 'webgpu', model, image: PHOTO }, transfer: [model] },
    ]);
  });

  it('ends the worker once it answered, so the model leaves memory', async () => {
    const { worker, estimator } = setUp();
    const run = estimator.run(PHOTO);
    worker.reply({ ok: true, map: new Float32Array(2) });
    await run;
    expect(worker.terminations).toBe(1);
  });

  it('turns a failure the worker reports into a LivingPhotoError with its code', async () => {
    const { worker, estimator } = setUp();

    const run = estimator.run(PHOTO).catch((e: unknown) => e);
    worker.reply({ ok: false, code: 'MODEL_FAILED', detail: 'WebGPU device lost' });

    const error = await run;
    expect(error).toBeInstanceOf(LivingPhotoError);
    expect(error).toMatchObject({ code: 'MODEL_FAILED', cause: 'WebGPU device lost' });
    expect(worker.terminations).toBe(1);
  });

  it.each([
    ['a map that is not a Float32Array', { ok: true, map: [0.5, 0.5] }],
    ['a code this build does not know', { ok: false, code: 'SOMETHING_NEW', detail: '' }],
    ['no answer object at all', 'done'],
  ])('treats %s as MODEL_FAILED', async (_case, data) => {
    const { worker, estimator } = setUp();
    const run = estimator.run(PHOTO);
    worker.reply(data);
    await expect(run).rejects.toMatchObject({ code: 'MODEL_FAILED' });
  });

  it('fails with MODEL_FAILED when the worker itself fails (blocked script, crash)', async () => {
    const { worker, estimator } = setUp();
    const run = estimator.run(PHOTO);
    worker.crash();
    await expect(run).rejects.toMatchObject({ code: 'MODEL_FAILED' });
    expect(worker.terminations).toBe(1);
  });

  it('stops the worker at once when cancelled during inference, and rejects with AbortError', async () => {
    const controller = new AbortController();
    const { worker, estimator } = setUp(controller.signal);

    const run = estimator.run(PHOTO);
    controller.abort();

    await expect(run).rejects.toMatchObject({ name: 'AbortError' });
    expect(worker.terminations).toBe(1);
    worker.reply({ ok: true, map: new Float32Array(2) });
    expect(worker.terminations).toBe(1);
  });

  it('starts no worker when already cancelled', async () => {
    const controller = new AbortController();
    controller.abort();
    const { spawn, estimator } = setUp(controller.signal);

    await expect(estimator.run(PHOTO)).rejects.toMatchObject({ name: 'AbortError' });
    expect(spawn).not.toHaveBeenCalled();
  });

  it('lets a later cancel pass once the worker answered', async () => {
    const controller = new AbortController();
    const { worker, estimator } = setUp(controller.signal);
    const run = estimator.run(PHOTO);
    worker.reply({ ok: true, map: new Float32Array(2) });
    await run;

    controller.abort();

    expect(worker.terminations).toBe(1);
  });
});

describe('failureOf', () => {
  it('keeps the code of a LivingPhotoError raised in the worker', () => {
    expect(failureOf(new LivingPhotoError('SUBJECT_NOT_FOUND'))).toMatchObject({
      ok: false,
      code: 'SUBJECT_NOT_FOUND',
    });
  });

  it('reports any other failure as MODEL_FAILED, with its message for the console', () => {
    expect(failureOf(new Error('no available backend found'))).toEqual({
      ok: false,
      code: 'MODEL_FAILED',
      detail: 'Error: no available backend found',
    });
  });
});
