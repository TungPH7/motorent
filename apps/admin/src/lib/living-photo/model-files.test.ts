import { describe, expect, it } from 'vitest';
import { MODEL_FILES } from './model-files';

/** A file of an onnx-community repo at one commit (40 hex digits), never at a moving branch. */
const PINNED_FILE =
  /^https:\/\/huggingface\.co\/onnx-community\/[\w.-]+\/resolve\/[0-9a-f]{40}\/onnx\/[\w.]+\.onnx$/;

describe('MODEL_FILES', () => {
  it('pins every model file to a commit, so every browser runs the same model', () => {
    const urls = Object.values(MODEL_FILES).flatMap((byBackend) => Object.values(byBackend));
    expect(urls).toHaveLength(4);
    for (const url of urls) expect(url).toMatch(PINNED_FILE);
  });

  it('uses the reviewed commit of each repo', () => {
    for (const url of Object.values(MODEL_FILES.mask)) {
      expect(url).toContain(
        '/BiRefNet_lite-ONNX/resolve/de15b22ba131738a16dff04aab8bdf8dc32e3ac1/',
      );
    }
    for (const url of Object.values(MODEL_FILES.depth)) {
      expect(url).toContain(
        '/depth-anything-v2-small/resolve/4472b7362082ad9968fee890ca0f1e5aca36b93d/',
      );
    }
  });
});
