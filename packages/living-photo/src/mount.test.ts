// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { mountLivingPhoto } from './mount';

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
});
