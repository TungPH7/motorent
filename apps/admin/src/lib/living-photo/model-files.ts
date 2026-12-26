import type { Backend } from './backend';

/** The two models: which pixels are the bike (mask), and how near each pixel is (depth). */
export type ModelRole = 'mask' | 'depth';

const HUB_ORIGIN = 'https://huggingface.co';
/** BiRefNet lite (MIT). Its repo has no quantized file: fp16 for WebGPU, fp32 for WebAssembly. */
const MASK_REPO = 'onnx-community/BiRefNet_lite-ONNX';
/** Depth Anything V2 Small (Apache-2.0). WebAssembly runs the 8-bit file, a quarter of fp32. */
const DEPTH_REPO = 'onnx-community/depth-anything-v2-small';

const fileUrl = (repo: string, path: string) => `${HUB_ORIGIN}/${repo}/resolve/main/${path}`;

/**
 * The model file for each role and backend. Sizes on 26/12/2026 (checked against the repos' file
 * lists): mask 114.5 MB (fp16) / 224.0 MB (fp32); depth 49.6 MB (fp16) / 27.3 MB (quantized).
 * `resolve/main` redirects to the Hugging Face CDN (`*.hf.co`); A2's CSP must allow both.
 */
export const MODEL_FILES: Record<ModelRole, Record<Backend, string>> = {
  mask: {
    webgpu: fileUrl(MASK_REPO, 'onnx/model_fp16.onnx'),
    wasm: fileUrl(MASK_REPO, 'onnx/model.onnx'),
  },
  depth: {
    webgpu: fileUrl(DEPTH_REPO, 'onnx/model_fp16.onnx'),
    wasm: fileUrl(DEPTH_REPO, 'onnx/model_quantized.onnx'),
  },
};
