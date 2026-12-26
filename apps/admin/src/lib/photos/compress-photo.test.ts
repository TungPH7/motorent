import { afterEach, describe, expect, it, vi } from 'vitest';
import { compressPhoto } from './compress-photo';
import { longEdgeFor } from './long-edge';

/** jsdom has no 2D canvas: a stand-in records the size it was drawn at and what it was asked for. */
function stubCanvas() {
  const drawn: { width: number; height: number }[] = [];
  const asked: { type?: string; quality?: unknown }[] = [];
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function getContext(
    this: HTMLCanvasElement,
  ) {
    const { width, height } = this;
    return {
      drawImage: () => drawn.push({ width, height }),
    } as unknown as CanvasRenderingContext2D;
  });
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(
    (callback: BlobCallback, type?: string, quality?: unknown) => {
      asked.push({ type, quality });
      callback(new Blob([new Uint8Array([0xff, 0xd8, 0xff])], { type }));
    },
  );
  return { drawn, asked };
}

const bitmap = (width: number, height: number) => {
  const close = vi.fn();
  return { bitmap: { width, height, close } as unknown as ImageBitmap, close };
};

describe('compressPhoto', () => {
  afterEach(() => vi.restoreAllMocks());

  it('scales a camera photo down to a 1600 px long edge, as a JPEG', async () => {
    const { drawn, asked } = stubCanvas();
    const { bitmap: photo, close } = bitmap(4000, 3000);
    const decode = vi.fn(() => Promise.resolve(photo));
    const result = await compressPhoto(new Blob(['raw']), { decode });
    expect(decode).toHaveBeenCalledWith(expect.any(Blob), { imageOrientation: 'from-image' });
    expect(drawn).toEqual([{ width: 1600, height: 1200 }]);
    expect(asked).toEqual([{ type: 'image/jpeg', quality: 0.82 }]);
    expect(result.type).toBe('image/jpeg');
    expect(close).toHaveBeenCalled();
  });

  it('keeps a small photo at its size, but still redraws it to drop its EXIF (GPS)', async () => {
    const { drawn } = stubCanvas();
    const { bitmap: photo } = bitmap(900, 1200);
    await compressPhoto(new Blob(['raw']), { decode: () => Promise.resolve(photo) });
    expect(drawn).toEqual([{ width: 900, height: 1200 }]);
  });

  it('a hero kind keeps a 2400 px long edge, a model photo 1600 px', async () => {
    const { drawn } = stubCanvas();
    for (const kind of ['HOME_HERO_WIDE', 'HOME_HERO_TALL', 'BIKE_MODEL', 'BIKE_ISLAND'] as const) {
      const { bitmap: photo } = bitmap(4800, 3600);
      await compressPhoto(new Blob(['raw']), {
        longEdgePx: longEdgeFor(kind),
        decode: () => Promise.resolve(photo),
      });
    }
    expect(drawn).toEqual([
      { width: 2400, height: 1800 },
      { width: 2400, height: 1800 },
      { width: 1600, height: 1200 },
      { width: 1600, height: 1200 },
    ]);
  });
});
