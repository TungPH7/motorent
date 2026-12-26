/** Where the models run: on the graphics card, or on the processor. */
export type Backend = 'webgpu' | 'wasm';

/** The WebGPU feature the half-precision (fp16) models need; TypeScript's DOM types have no WebGPU. */
const HALF_PRECISION_FEATURE = 'shader-f16';

interface GpuAdapterLike {
  readonly features: { has(feature: string): boolean };
}

interface GpuLike {
  requestAdapter(): Promise<GpuAdapterLike | null>;
}

/**
 * WebGPU when the browser gives an adapter that runs half-precision shaders (the WebGPU models are
 * fp16), else WebAssembly. Never rejects: any doubt falls back to WebAssembly, which always works.
 */
export async function pickBackend(nav: Navigator): Promise<Backend> {
  const gpu = (nav as Navigator & { gpu?: GpuLike }).gpu;
  if (typeof gpu?.requestAdapter !== 'function') return 'wasm';
  try {
    const adapter = await gpu.requestAdapter();
    return adapter?.features.has(HALF_PRECISION_FEATURE) === true ? 'webgpu' : 'wasm';
  } catch {
    return 'wasm';
  }
}
