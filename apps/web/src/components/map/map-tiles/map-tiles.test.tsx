import { act, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MapTile } from '~/lib/map/tile-layout';

const TILES: MapTile[] = [
  { key: '1/0/0', url: 'https://tile.test/1/0/0.png', left: 0, top: 0 },
  { key: '1/1/0', url: 'https://tile.test/1/1/0.png', left: 256, top: 0 },
];

let observers: {
  callback: IntersectionObserverCallback;
  options: IntersectionObserverInit | undefined;
}[] = [];
let images: FakeImage[] = [];
const context = { setTransform: vi.fn(), drawImage: vi.fn() };

class FakeImage {
  referrerPolicy = '';
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  private source = '';
  constructor() {
    images.push(this);
  }
  get src() {
    return this.source;
  }
  set src(value: string) {
    this.source = value;
  }
}

class FakeObserver {
  constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
    observers.push({ callback, options });
  }
  observe() {}
  disconnect() {}
  unobserve() {}
  takeRecords() {
    return [];
  }
}

async function mount() {
  vi.resetModules();
  const { MapTiles } = await import('./map-tiles');
  return render(<MapTiles tiles={TILES} />);
}

const see = () =>
  act(() => {
    for (const { callback } of observers) {
      callback([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver);
    }
  });

const interact = () =>
  act(async () => {
    window.dispatchEvent(new Event('scroll'));
    await Promise.resolve();
  });

describe('MapTiles', () => {
  beforeEach(() => {
    observers = [];
    images = [];
    vi.stubGlobal('IntersectionObserver', FakeObserver);
    vi.stubGlobal('Image', FakeImage);
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      context as unknown as CanvasRenderingContext2D,
    );
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('draws a canvas hidden from assistive technology', async () => {
    const { container } = await mount();
    expect(container.querySelector('canvas')).toHaveAttribute('aria-hidden', 'true');
  });

  it('loads nothing before the guest interacts', async () => {
    await mount();
    see();
    await Promise.resolve();
    expect(images).toHaveLength(0);
  });

  it('loads the tiles once seen and interacted with', async () => {
    await mount();
    see();
    await interact();
    expect(images.map((image) => image.src)).toEqual(TILES.map((tile) => tile.url));
    expect(images[0]?.referrerPolicy).toBe('strict-origin-when-cross-origin');
  });

  it('draws each tile where it lies as it arrives', async () => {
    await mount();
    see();
    await interact();
    images[1]?.onload?.();
    expect(context.drawImage).toHaveBeenCalledExactlyOnceWith(images[1], 256, 0, 256, 256);
  });

  it('marks the canvas ready after a tile draws', async () => {
    const { container } = await mount();
    const canvas = container.querySelector('canvas');
    see();
    await interact();
    images[0]?.onerror?.();
    expect(canvas).not.toHaveAttribute('data-tiles');
    images[1]?.onload?.();
    expect(canvas).toHaveAttribute('data-tiles', 'ready');
  });

  it('is not ready again until the tiles of a new place draw', async () => {
    vi.resetModules();
    const { MapTiles } = await import('./map-tiles');
    const { container, rerender } = render(<MapTiles tiles={TILES} />);
    see();
    await interact();
    images[0]?.onload?.();
    rerender(<MapTiles tiles={TILES.slice(1)} />);
    // A new place starts from an empty canvas.
    expect(container.querySelector('canvas')).not.toHaveAttribute('data-tiles');
  });

  it('draws nothing and does not throw where there is no canvas support', async () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    await mount();
    see();
    await interact();
    expect(images).toHaveLength(0);
  });

  it('watches for the map to come within 200px of the screen', async () => {
    await mount();
    expect(observers[0]?.options).toMatchObject({ rootMargin: '200px' });
  });

  it('sizes the canvas for the screen, up to twice the drawing', async () => {
    vi.stubGlobal('devicePixelRatio', 3);
    const { container } = await mount();
    const canvas = container.querySelector('canvas');
    expect(canvas?.width).toBe(1280);
    expect(canvas?.height).toBe(800);
  });

  it('counts the map as seen where IntersectionObserver is missing', async () => {
    vi.stubGlobal('IntersectionObserver', undefined);
    await mount();
    expect(images).toHaveLength(0);
    await interact();
    expect(images).toHaveLength(TILES.length);
  });

  it('loads nothing off screen', async () => {
    await mount();
    await interact();
    expect(images).toHaveLength(0);
  });

  it('survives a tile that fails and an unmount before tiles arrive', async () => {
    const { unmount } = await mount();
    see();
    await interact();
    images[0]?.onerror?.();
    unmount();
    expect(images[1]?.onload).toBeNull();
    images[1]?.onload?.();
    expect(context.drawImage).not.toHaveBeenCalled();
  });
});
