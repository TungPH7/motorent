import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { preloadImage } from './preload-image';

const MAP_URL = '/photos/bike-models/evo/p1.depth-a1.png';

/** jsdom loads no images: each test decides how the image's decode() ends. */
const decoding: {
  images: HTMLImageElement[];
  finish: (() => void) | null;
  fail: ((error: Error) => void) | null;
} = { images: [], finish: null, fail: null };

beforeEach(() => {
  decoding.images = [];
  Object.defineProperty(HTMLImageElement.prototype, 'decode', {
    configurable: true,
    writable: true,
    value(this: HTMLImageElement) {
      decoding.images.push(this);
      return new Promise<void>((resolve, reject) => {
        decoding.finish = resolve;
        decoding.fail = reject;
      });
    },
  });
});

afterEach(() => {
  Reflect.deleteProperty(HTMLImageElement.prototype, 'decode');
});

describe('preloadImage', () => {
  it('loads the image at low priority and resolves once it is decoded', async () => {
    const done = preloadImage(window, MAP_URL, new AbortController().signal);
    const [image] = decoding.images;
    expect(image?.getAttribute('src')).toBe(MAP_URL);
    expect(image?.decoding).toBe('async');
    expect(image?.fetchPriority).toBe('low');
    expect(image?.isConnected).toBe(false);
    decoding.finish?.();
    await expect(done).resolves.toBeUndefined();
  });

  it('rejects when the image cannot be shown (missing, broken)', async () => {
    const done = preloadImage(window, MAP_URL, new AbortController().signal);
    decoding.fail?.(new Error('EncodingError'));
    await expect(done).rejects.toThrow('EncodingError');
  });

  it('stops the download and rejects when aborted', async () => {
    const controller = new AbortController();
    const done = preloadImage(window, MAP_URL, controller.signal);
    const [image] = decoding.images;
    controller.abort();
    expect(image?.hasAttribute('src')).toBe(false);
    // A decode that still ends well does not count once aborted.
    decoding.finish?.();
    await expect(done).rejects.toThrow();
  });
});
