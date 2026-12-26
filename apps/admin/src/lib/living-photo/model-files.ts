import type { Backend } from './backend';

/** The two models: which pixels are the bike (mask), and how near each pixel is (depth). */
export type ModelRole = 'mask' | 'depth';

const HUB_ORIGIN = 'https://huggingface.co';

/** A Hugging Face repo at one commit: the code relies on each file's inputs and outputs. */
interface PinnedRepo {
  name: string;
  commit: string;
}

/**
 * BiRefNet lite (ZhengPeng7/BiRefNet_lite, MIT), in two browser-ready re-exports of its weights,
 * both MIT. The official ONNX export (onnx-community/BiRefNet_lite-ONNX) does not run in
 * onnxruntime-web: on WebGPU its 32-output Split nodes need 17 storage buffers where laptop GPUs
 * give 16, and on WebAssembly at 1024 px its deformable convolutions run out of the 32-bit heap
 * (std::bad_alloc). Checked on an Intel Gen12LP laptop with onnxruntime-web 1.31.1, 26/12/2026.
 * - WebGPU: the same graph with its topology patched for WebGPU, fp16, 1024 px.
 * - WebAssembly: re-exported at 512 px, fp32, which fits the heap.
 * Both take ImageNet-normalised float32 and answer logits (the mask estimator applies a sigmoid).
 */
const MASK_REPOS: Record<Backend, PinnedRepo> = {
  webgpu: {
    name: 'jiabins0303/birefnet-lite-1024-webgpu',
    commit: '1ad01cef0f4101a285c5a3e0bd7f15597d93403f',
  },
  wasm: {
    name: 'studioludens/birefnet-lite-512',
    commit: '962e67969ec6acec9c19fab76acee4f5e22e990c',
  },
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
 * The model file for each role and backend. `resolve/` redirects to the Hugging Face CDN
 * (`*.hf.co`); A2's CSP must allow both.
 */
export const MODEL_FILES: Record<ModelRole, Record<Backend, string>> = {
  mask: {
    webgpu: fileUrl(MASK_REPOS.webgpu, 'onnx/model_fp16.onnx'),
    wasm: fileUrl(MASK_REPOS.wasm, 'onnx/model.onnx'),
  },
  depth: {
    webgpu: fileUrl(DEPTH_REPO, 'onnx/model_fp16.onnx'),
    wasm: fileUrl(DEPTH_REPO, 'onnx/model_quantized.onnx'),
  },
};

/** The square (px) each mask file was exported for: its input, and the size of its mask. */
export const MASK_INPUT_EDGE: Record<Backend, number> = { webgpu: 1024, wasm: 512 };

/**
 * Each file's size in MB (10⁶ bytes, rounded) at its pinned commit, checked 26/12/2026:
 * mask 114.8 (fp16) / 191.9 (fp32); depth 49.6 (fp16) / 27.3 (quantized).
 */
const MODEL_FILE_MB: Record<ModelRole, Record<Backend, number>> = {
  mask: { webgpu: 115, wasm: 192 },
  depth: { webgpu: 50, wasm: 27 },
};

const downloadOf = (backend: Backend) => MODEL_FILE_MB.mask[backend] + MODEL_FILE_MB.depth[backend];

/**
 * About how much the first run downloads (MB), for the owner to know before starting: at least
 * both files of one backend (WebGPU 165, WebAssembly 219), at most every file, when WebGPU fails
 * both models and each falls back to WebAssembly (384). Later runs read the browser cache.
 */
export const FIRST_DOWNLOAD_MB = {
  min: Math.min(downloadOf('webgpu'), downloadOf('wasm')),
  max: downloadOf('webgpu') + downloadOf('wasm'),
} as const;
