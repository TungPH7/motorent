// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { mountLivingPhoto } from './mount';
import { createLivingPhoto } from './renderer';

vi.mock('./renderer', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./renderer')>();
  return { ...actual, createLivingPhoto: vi.fn(actual.createLivingPhoto) };
});

describe('mountLivingPhoto', () => {
  it('resolves null and wires nothing when the canvas gives no WebGL', async () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    const frame = document.createElement('div');
    const canvas = document.createElement('canvas');
    frame.append(canvas);
    document.body.append(frame);
    const windowListeners = vi.spyOn(window, 'addEventListener');
    const documentListeners = vi.spyOn(document, 'addEventListener');
    const frameListeners = vi.spyOn(frame, 'addEventListener');
    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    const mounted = await mountLivingPhoto({
      frame,
      canvas,
      photoUrl: '/photos/model.jpg',
      depthUrl: '/photos/model.depth.png',
      halo: 'shadow',
      win: window,
    });

    expect(mounted).toBeNull();
    expect(windowListeners).not.toHaveBeenCalled();
    expect(documentListeners).not.toHaveBeenCalled();
    expect(frameListeners).not.toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
    frame.remove();
  });

  it('cutout is passed to the renderer', async () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      {} as unknown as RenderingContext,
    );
    // jsdom loads no image: decoding succeeds at once.
    Object.defineProperty(HTMLImageElement.prototype, 'decode', {
      configurable: true,
      value: () => Promise.resolve(),
    });
    vi.mocked(createLivingPhoto).mockReturnValue(null);
    const canvas = document.createElement('canvas');

    await mountLivingPhoto({
      frame: document.createElement('div'),
      canvas,
      photoUrl: '/photos/model.jpg',
      depthUrl: '/photos/model.depth.png',
      halo: 'shadow',
      cutout: true,
      win: window,
    });

    expect(createLivingPhoto).toHaveBeenCalledExactlyOnceWith(
      canvas,
      expect.any(HTMLImageElement),
      expect.any(HTMLImageElement),
      'shadow',
      { cutout: true },
    );
    Reflect.deleteProperty(HTMLImageElement.prototype, 'decode');
  });
});
