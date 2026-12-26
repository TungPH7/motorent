import { afterEach, describe, expect, it, vi } from 'vitest';
import type { InferenceRequest } from './inference-protocol';

/** What onnxruntime said on an Intel laptop GPU for the official BiRefNet lite export. */
const GPU_REFUSAL = new Error('Too many storage buffers in shader. Current: 17, Max is 16');

vi.mock('onnxruntime-web/webgpu', () => ({
  env: { wasm: {} },
  InferenceSession: { create: () => Promise.reject(GPU_REFUSAL) },
  Tensor: class {},
}));

const REQUEST: InferenceRequest = {
  role: 'mask',
  backend: 'webgpu',
  model: new ArrayBuffer(8),
  image: { width: 2, height: 1, data: new Uint8ClampedArray(2 * 4), colorSpace: 'srgb' },
};

afterEach(() => {
  vi.restoreAllMocks();
  vi.resetModules();
});

describe('inference worker', () => {
  it('logs the real cause of a failure before it answers MODEL_FAILED', async () => {
    const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const answered = vi.spyOn(self, 'postMessage').mockImplementation(() => undefined);
    // jsdom runs the worker's module on the window: `self` is where it listens and answers.
    await import('./inference.worker');

    self.dispatchEvent(new MessageEvent('message', { data: REQUEST }));

    await vi.waitFor(() => expect(answered).toHaveBeenCalledTimes(1));
    expect(answered.mock.calls[0]?.[0]).toMatchObject({ ok: false, code: 'MODEL_FAILED' });
    expect(logged).toHaveBeenCalledTimes(1);
    const call: unknown[] = logged.mock.calls[0] ?? [];
    const [message, ...details] = call;
    expect(message).toEqual(expect.stringContaining('mask'));
    expect(message).toEqual(expect.stringContaining('webgpu'));
    expect(details).toContain(GPU_REFUSAL);
  });
});
