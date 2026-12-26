import type { Backend } from './backend';

/** The two models: which pixels are the bike (mask), and how near each pixel is (depth). */
export type ModelRole = 'mask' | 'depth';

const HUB_ORIGIN = 'https://huggingface.co';

/** A Hugging Face repo at one commit: the code relies on each file's inputs and outputs. */
interface PinnedRepo {
  name: string;
  commit: string;
}

/** BiRefNet lite (MIT). Its repo has no quantized file: fp16 for WebGPU, fp32 for WebAssembly. */
const MASK_REPO: PinnedRepo = {
  name: 'onnx-community/BiRefNet_lite-ONNX',
  commit: 'de15b22ba131738a16dff04aab8bdf8dc32e3ac1',
};
/** Depth Anything V2 Small (Apache-2.0). WebAssembly runs the 8-bit file, a quarter of fp32. */
const DEPTH_REPO: PinnedRepo = {
  name: 'onnx-community/depth-anything-v2-small',
  commit: '4472b7362082ad9968fee890ca0f1e5aca36b93d',
};

/**
 * A file at its pinned commit, never at `main`: a file re-exported upstream (say, with the sigmoid
 * baked in) would otherwise change every new map without notice. The cache is keyed by URL, so a
 * new commit here also means a fresh download.
 */
const fileUrl = (repo: PinnedRepo, path: string) =>
  `${HUB_ORIGIN}/${repo.name}/resolve/${repo.commit}/${path}`;

/**
 * The model file for each role and backend. Sizes at the pinned commits (checked 26/12/2026):
 * mask 114.5 MB (fp16) / 224.0 MB (fp32); depth 49.6 MB (fp16) / 27.3 MB (quantized).
 * `resolve/` redirects to the Hugging Face CDN (`*.hf.co`); A2's CSP must allow both.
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
