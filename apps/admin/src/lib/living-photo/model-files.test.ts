import { describe, expect, it } from 'vitest';
import { FIRST_DOWNLOAD_MB, MASK_INPUT_EDGE, MODEL_FILES } from './model-files';

/** A file of a Hugging Face repo at one commit (40 hex digits), never at a moving branch. */
const PINNED_FILE =
  /^https:\/\/huggingface\.co\/[\w.-]+\/[\w.-]+\/resolve\/[0-9a-f]{40}\/onnx\/[\w.]+\.onnx$/;

describe('MODEL_FILES', () => {
  it('pins every model file to a commit, so every browser runs the same model', () => {
    const urls = Object.values(MODEL_FILES).flatMap((byBackend) => Object.values(byBackend));
    expect(urls).toHaveLength(4);
    for (const url of urls) expect(url).toMatch(PINNED_FILE);
  });

  it('runs the BiRefNet lite exports that onnxruntime-web can run, each at its reviewed commit', () => {
    // The official export fails in the browser: too many storage buffers for WebGPU, and out of
    // the 32-bit WebAssembly heap at 1024 px. Both of these keep its weights (MIT).
    expect(MODEL_FILES.mask).toEqual({
      webgpu:
        'https://huggingface.co/jiabins0303/birefnet-lite-1024-webgpu/resolve/1ad01cef0f4101a285c5a3e0bd7f15597d93403f/onnx/model_fp16.onnx',
      wasm: 'https://huggingface.co/studioludens/birefnet-lite-512/resolve/962e67969ec6acec9c19fab76acee4f5e22e990c/onnx/model.onnx',
    });
  });

  it('keeps Depth Anything V2 Small at its reviewed commit', () => {
    for (const url of Object.values(MODEL_FILES.depth)) {
      expect(url).toContain(
        '/onnx-community/depth-anything-v2-small/resolve/4472b7362082ad9968fee890ca0f1e5aca36b93d/',
      );
    }
  });

  it('feeds each mask file the square it was exported for', () => {
    expect(MASK_INPUT_EDGE).toEqual({ webgpu: 1024, wasm: 512 });
  });

  it('says how much the first run downloads: one backend at least, every file at most', () => {
    // WebGPU 115 + 50 MB; WebAssembly 192 + 27 MB; a WebGPU run that falls back adds the latter.
    expect(FIRST_DOWNLOAD_MB).toEqual({ min: 165, max: 384 });
  });
});
