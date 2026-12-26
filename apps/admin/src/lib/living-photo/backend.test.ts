import { describe, expect, it } from 'vitest';
import { pickBackend } from './backend';

/** A navigator whose WebGPU answers `requestAdapter` with `adapter` (or throws). */
function navigatorWith(gpu: unknown): Navigator {
  return Object.assign(Object.create(navigator) as Navigator, { gpu });
}

const adapter = (...features: string[]) => ({ features: new Set(features) });

describe('pickBackend', () => {
  it('uses WebGPU when the browser gives an adapter that runs half-precision shaders', async () => {
    const nav = navigatorWith({ requestAdapter: () => Promise.resolve(adapter('shader-f16')) });
    await expect(pickBackend(nav)).resolves.toBe('webgpu');
  });

  it('falls back to WebAssembly without WebGPU', async () => {
    await expect(pickBackend(navigatorWith(undefined))).resolves.toBe('wasm');
  });

  it('falls back to WebAssembly when no adapter is available', async () => {
    const nav = navigatorWith({ requestAdapter: () => Promise.resolve(null) });
    await expect(pickBackend(nav)).resolves.toBe('wasm');
  });

  it('falls back to WebAssembly when the adapter cannot run the half-precision models', async () => {
    const nav = navigatorWith({ requestAdapter: () => Promise.resolve(adapter()) });
    await expect(pickBackend(nav)).resolves.toBe('wasm');
  });

  it('falls back to WebAssembly when asking for an adapter fails', async () => {
    const nav = navigatorWith({ requestAdapter: () => Promise.reject(new Error('GPU process')) });
    await expect(pickBackend(nav)).resolves.toBe('wasm');
  });
});
