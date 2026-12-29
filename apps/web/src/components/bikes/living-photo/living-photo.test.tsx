import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { canAnimate, readEnvironment } from '@motorent/living-photo/capability';
import { parseCssColor } from '@motorent/living-photo/css-color';
import { mountLivingPhoto, type MountedLivingPhoto } from '@motorent/living-photo/mount';
import { GROUND_COLOR_TOKENS, REVEAL_S, type Halo } from '@motorent/living-photo/renderer';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import { preloadImage } from '~/lib/browser/preload-image';
import { LivingPhoto, type LivingPhotoProps } from './living-photo';

vi.mock('@motorent/living-photo/mount', () => ({ mountLivingPhoto: vi.fn() }));
vi.mock('@motorent/living-photo/capability', () => ({
  canAnimate: vi.fn(),
  readEnvironment: vi.fn(),
}));
vi.mock('~/lib/browser/preload-image', () => ({ preloadImage: vi.fn() }));

const SRC = '/photos/bike-models/evo/p1.jpg';
const DEPTH_SRC = '/photos/bike-models/evo/p1.depth-a1.png';
const ALT = 'VinFast Evo';
/** The size next/image picked for the screen: the pixels the guest already sees. */
const CURRENT_SRC =
  'http://localhost:3000/_next/image?url=%2Fphotos%2Fbike-models%2Fevo%2Fp1.jpg&w=828&q=75';
const ENVIRONMENT = { reducedMotion: false, saveData: false, webgl: true, deviceMemoryGb: 8 };

/** The still image loads, as a browser reports it (complete, then load): the map may load after it. */
function loadPhoto(image: HTMLElement) {
  Object.defineProperty(image, 'complete', { configurable: true, value: true });
  act(() => {
    fireEvent.load(image);
  });
}

/** Renders the photo in a frame; by default its still image has loaded, as after the first paint. */
function renderPhoto(props: Partial<LivingPhotoProps> = {}, { loaded = true } = {}) {
  const result = render(
    <div style={{ position: 'relative' }}>
      <LivingPhoto
        src={SRC}
        depthSrc={DEPTH_SRC}
        alt={ALT}
        sizes="100vw"
        priority
        className="page-photo"
        {...props}
      />
    </div>,
  );
  const image = screen.getByRole('img', { name: ALT });
  Object.defineProperty(image, 'currentSrc', { configurable: true, value: CURRENT_SRC });
  if (loaded) loadPhoto(image);
  return { ...result, image, frame: image.parentElement };
}

/** The first interaction: the living photo may load now. */
function interact() {
  act(() => {
    window.dispatchEvent(new Event('pointermove'));
  });
}

/** A mounted living photo whose calls the test reads. */
function mounted(): { destroy: Mock<() => void>; setHalo: Mock<(halo: Halo) => void> } {
  return { destroy: vi.fn(), setHalo: vi.fn() };
}

function mountOptions() {
  const options = vi.mocked(mountLivingPhoto).mock.calls[0]?.[0];
  if (options === undefined) throw new Error('mountLivingPhoto was not called');
  return options;
}

/** A preload of the depth map that the test ends. */
function pendingPreload(): { finish: () => void } {
  let finish: () => void = () => undefined;
  vi.mocked(preloadImage).mockReturnValue(
    new Promise<void>((resolve) => {
      finish = resolve;
    }),
  );
  return { finish: () => finish() };
}

/** Lets a MutationObserver deliver its records. */
const flushObservers = () => new Promise((resolve) => setTimeout(resolve, 0));

beforeEach(() => {
  vi.mocked(readEnvironment).mockReturnValue(ENVIRONMENT);
  vi.mocked(canAnimate).mockReturnValue(true);
  vi.mocked(mountLivingPhoto).mockResolvedValue(mounted());
  vi.mocked(preloadImage).mockResolvedValue(undefined);
});

afterEach(() => {
  document.documentElement.removeAttribute('data-mode');
});

describe('LivingPhoto', () => {
  it('without a depth map is only the still image, as before', () => {
    const { image, frame, container } = renderPhoto({ depthSrc: null });
    expect(image).toHaveAttribute('loading', 'eager');
    expect(image).toHaveAttribute('fetchpriority', 'high');
    expect(image).toHaveClass('page-photo');
    expect(frame).not.toHaveAttribute('data-depth');
    interact();
    expect(container.querySelector('canvas')).toBeNull();
    expect(readEnvironment).not.toHaveBeenCalled();
    expect(preloadImage).not.toHaveBeenCalled();
    expect(mountLivingPhoto).not.toHaveBeenCalled();
  });

  it('loads a photo lower on the page lazily, without the high priority', () => {
    const { image } = renderPhoto({ priority: false, depthSrc: null });
    expect(image).toHaveAttribute('loading', 'lazy');
    expect(image).not.toHaveAttribute('fetchpriority');
  });

  it('marks a photo with a depth map, which dark mode uses as the mask', () => {
    const { frame } = renderPhoto();
    expect(frame).toHaveAttribute('data-depth');
    expect(frame).toHaveStyle({ '--living-photo-depth': `url("${DEPTH_SRC}")` });
  });

  it('keeps the whole photo, dark mode too, until its depth map is in', async () => {
    document.documentElement.setAttribute('data-mode', 'dark');
    const preload = pendingPreload();
    const { image, frame } = renderPhoto({}, { loaded: false });
    // The photo comes first: the map waits for it.
    expect(preloadImage).not.toHaveBeenCalled();
    loadPhoto(image);
    expect(preloadImage).toHaveBeenCalledExactlyOnceWith(
      window,
      DEPTH_SRC,
      expect.any(AbortSignal),
    );
    expect(frame).not.toHaveAttribute('data-mask');
    await act(async () => {
      preload.finish();
      await Promise.resolve();
    });
    expect(frame).toHaveAttribute('data-mask', 'ready');
  });

  it('loads the depth map at once when the photo loaded before the page came alive', async () => {
    document.documentElement.setAttribute('data-mode', 'dark');
    vi.spyOn(HTMLImageElement.prototype, 'complete', 'get').mockReturnValue(true);
    const { frame } = renderPhoto({}, { loaded: false });
    expect(preloadImage).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(frame).toHaveAttribute('data-mask', 'ready'));
  });

  it('stays the whole still photo when its depth map cannot be loaded', async () => {
    document.documentElement.setAttribute('data-mode', 'dark');
    vi.mocked(preloadImage).mockRejectedValue(new Error('404'));
    const { container, frame } = renderPhoto();
    interact();
    await flushObservers();
    expect(frame).not.toHaveAttribute('data-mask');
    expect(container.querySelector('canvas')).toBeNull();
    expect(mountLivingPhoto).not.toHaveBeenCalled();
    expect(screen.getByRole('img', { name: ALT })).toBeInTheDocument();
  });

  it('waits for the depth map before it brings the photo to life', async () => {
    const preload = pendingPreload();
    const { container } = renderPhoto();
    interact();
    await flushObservers();
    expect(container.querySelector('canvas')).toBeNull();
    expect(mountLivingPhoto).not.toHaveBeenCalled();
    await act(async () => {
      preload.finish();
      await Promise.resolve();
    });
    await waitFor(() => expect(mountLivingPhoto).toHaveBeenCalledTimes(1));
  });

  it('cancels the depth map when it leaves the page', () => {
    pendingPreload();
    const { unmount } = renderPhoto();
    interact();
    const signal = vi.mocked(preloadImage).mock.calls[0]?.[2];
    expect(signal?.aborted).toBe(false);
    unmount();
    expect(signal?.aborted).toBe(true);
  });

  it('does not load the depth map of a photo that left the page before it loaded', () => {
    document.documentElement.setAttribute('data-mode', 'dark');
    const { image, unmount } = renderPhoto({}, { loaded: false });
    unmount();
    fireEvent.load(image);
    expect(preloadImage).not.toHaveBeenCalled();
  });

  describe('loads the depth map only for something that uses it', () => {
    it('not in light mode before the first interaction or idle moment', async () => {
      const { frame } = renderPhoto();
      await flushObservers();
      expect(preloadImage).not.toHaveBeenCalled();
      expect(frame).not.toHaveAttribute('data-mask');
    });

    it('in light mode, for the canvas: once the device may animate, then it mounts', async () => {
      renderPhoto();
      interact();
      await waitFor(() => expect(mountLivingPhoto).toHaveBeenCalledTimes(1));
      expect(preloadImage).toHaveBeenCalledExactlyOnceWith(
        window,
        DEPTH_SRC,
        expect.any(AbortSignal),
      );
      const [preloaded] = vi.mocked(preloadImage).mock.invocationCallOrder;
      const [mounted] = vi.mocked(mountLivingPhoto).mock.invocationCallOrder;
      expect(preloaded).toBeLessThan(mounted ?? 0);
    });

    it('not in light mode on a device that should not animate', async () => {
      vi.mocked(canAnimate).mockReturnValue(false);
      renderPhoto();
      interact();
      await flushObservers();
      expect(preloadImage).not.toHaveBeenCalled();
    });

    it('not on a connection that saves data, dark mode included', async () => {
      document.documentElement.setAttribute('data-mode', 'dark');
      vi.mocked(readEnvironment).mockReturnValue({ ...ENVIRONMENT, saveData: true });
      vi.mocked(canAnimate).mockReturnValue(false);
      const { frame } = renderPhoto();
      interact();
      await flushObservers();
      expect(preloadImage).not.toHaveBeenCalled();
      expect(frame).not.toHaveAttribute('data-mask');
    });

    it('for the mask, as soon as the page turns dark', async () => {
      const { frame } = renderPhoto();
      await flushObservers();
      expect(preloadImage).not.toHaveBeenCalled();
      document.documentElement.setAttribute('data-mode', 'dark');
      await waitFor(() => expect(frame).toHaveAttribute('data-mask', 'ready'));
      expect(preloadImage).toHaveBeenCalledTimes(1);
    });

    it('once for both the mask and the canvas', async () => {
      document.documentElement.setAttribute('data-mode', 'dark');
      const preload = pendingPreload();
      const { frame } = renderPhoto();
      expect(preloadImage).toHaveBeenCalledTimes(1);
      // The device may animate while the map is still on its way: the same download serves both.
      interact();
      await flushObservers();
      expect(preloadImage).toHaveBeenCalledTimes(1);
      await act(async () => {
        preload.finish();
        await Promise.resolve();
      });
      await waitFor(() => expect(frame).toHaveAttribute('data-living', 'on'));
      expect(preloadImage).toHaveBeenCalledTimes(1);
    });

    it('not again for the canvas when the mask already loaded it', async () => {
      document.documentElement.setAttribute('data-mode', 'dark');
      const { frame } = renderPhoto();
      await waitFor(() => expect(frame).toHaveAttribute('data-mask', 'ready'));
      document.documentElement.setAttribute('data-mode', 'light');
      await flushObservers();
      interact();
      await waitFor(() => expect(frame).toHaveAttribute('data-living', 'on'));
      expect(preloadImage).toHaveBeenCalledTimes(1);
    });
  });

  it('lets a sideways scroller keep its swipe (the canvas then pans both ways)', () => {
    expect(renderPhoto({ inScroller: true }).frame).toHaveAttribute('data-in-scroller');
  });

  it('turns the bike with a sideways drag outside a scroller (the canvas pans down only)', () => {
    expect(renderPhoto().frame).not.toHaveAttribute('data-in-scroller');
  });

  it('keeps the still image where the device should not animate', async () => {
    vi.mocked(canAnimate).mockReturnValue(false);
    const { container, frame } = renderPhoto();
    interact();
    expect(readEnvironment).toHaveBeenCalledWith(window);
    expect(canAnimate).toHaveBeenCalledWith(ENVIRONMENT);
    await flushObservers();
    expect(container.querySelector('canvas')).toBeNull();
    expect(mountLivingPhoto).not.toHaveBeenCalled();
    expect(frame).not.toHaveAttribute('data-living');
  });

  it('waits for the first interaction or an idle moment before loading anything', async () => {
    const { container } = renderPhoto();
    await flushObservers();
    expect(canAnimate).not.toHaveBeenCalled();
    expect(container.querySelector('canvas')).toBeNull();
  });

  it('mounts the living photo over the still image, then hides the image', async () => {
    const living = mounted();
    vi.mocked(mountLivingPhoto).mockResolvedValue(living);
    const { container, frame } = renderPhoto();
    interact();
    await waitFor(() => expect(mountLivingPhoto).toHaveBeenCalledTimes(1));
    const options = mountOptions();
    const canvas = container.querySelector('canvas');
    expect(options.frame).toBe(frame);
    expect(options.canvas).toBe(canvas);
    expect(frame).toContainElement(canvas);
    expect(canvas).toHaveAttribute('aria-hidden', 'true');
    expect(options.photoUrl).toBe(CURRENT_SRC);
    expect(options.depthUrl).toBe(DEPTH_SRC);
    expect(options.halo).toBe('shadow');
    expect(options.win).toBe(window);
    await waitFor(() => expect(frame).toHaveAttribute('data-living', 'on'));
    // Still in the layout: only hidden (living-photo.module.css).
    expect(screen.getByRole('img', { name: ALT })).toBeInTheDocument();
    expect(mountLivingPhoto).toHaveBeenCalledTimes(1);
  });

  it('follows the page into dark mode with the red halo, and back', async () => {
    const living = mounted();
    vi.mocked(mountLivingPhoto).mockResolvedValue(living);
    const { frame } = renderPhoto();
    interact();
    await waitFor(() => expect(frame).toHaveAttribute('data-living', 'on'));
    document.documentElement.setAttribute('data-mode', 'dark');
    await waitFor(() => expect(living.setHalo).toHaveBeenLastCalledWith('red'));
    document.documentElement.setAttribute('data-mode', 'light');
    await waitFor(() => expect(living.setHalo).toHaveBeenLastCalledWith('shadow'));
  });

  it('catches up with a mode the guest chose while it was mounting', async () => {
    const living = mounted();
    let finish: (value: MountedLivingPhoto) => void = () => undefined;
    vi.mocked(mountLivingPhoto).mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    const { frame } = renderPhoto();
    interact();
    await waitFor(() => expect(mountLivingPhoto).toHaveBeenCalledTimes(1));
    expect(mountOptions().halo).toBe('shadow');
    document.documentElement.setAttribute('data-mode', 'dark');
    await flushObservers();
    finish(living);
    await waitFor(() => expect(frame).toHaveAttribute('data-living', 'on'));
    expect(living.setHalo).toHaveBeenCalledExactlyOnceWith('red');
  });

  it('starts with the red halo on a dark page', async () => {
    document.documentElement.setAttribute('data-mode', 'dark');
    renderPhoto();
    interact();
    await waitFor(() => expect(mountLivingPhoto).toHaveBeenCalledTimes(1));
    expect(mountOptions().halo).toBe('red');
  });

  it('keeps the grey shadow under a bike on an island, on a dark page too', async () => {
    document.documentElement.setAttribute('data-mode', 'dark');
    renderPhoto({ cutout: true });
    interact();
    await waitFor(() => expect(mountLivingPhoto).toHaveBeenCalledTimes(1));
    expect(mountOptions().halo).toBe('shadow');
    expect(mountOptions()).toMatchObject({ cutout: true, thinEdge: false });
  });

  it('takes the canvas away and keeps the still image when the living photo cannot run', async () => {
    vi.mocked(mountLivingPhoto).mockResolvedValue(null);
    const { container, frame } = renderPhoto();
    interact();
    await waitFor(() => expect(mountLivingPhoto).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(container.querySelector('canvas')).toBeNull());
    expect(frame).not.toHaveAttribute('data-living');
  });

  it('shows the still image again, for good, when the canvas loses its WebGL context', async () => {
    const living = mounted();
    vi.mocked(mountLivingPhoto).mockResolvedValue(living);
    const { container, frame } = renderPhoto();
    interact();
    await waitFor(() => expect(frame).toHaveAttribute('data-living', 'on'));
    const canvas = container.querySelector('canvas');
    expect(canvas).not.toBeNull();
    // A phone drops the context of a page sent to the background: the canvas is now empty.
    act(() => {
      canvas?.dispatchEvent(new Event('webglcontextlost'));
    });
    expect(frame).not.toHaveAttribute('data-living');
    expect(container.querySelector('canvas')).toBeNull();
    expect(living.destroy).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('img', { name: ALT })).toBeInTheDocument();
    // It stays the still image: no second living photo on the same page.
    interact();
    await flushObservers();
    expect(mountLivingPhoto).toHaveBeenCalledTimes(1);
    expect(container.querySelector('canvas')).toBeNull();
  });

  it('drops a living photo whose context was lost while it mounted', async () => {
    const living = mounted();
    let finish: (value: MountedLivingPhoto) => void = () => undefined;
    vi.mocked(mountLivingPhoto).mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    const { container, frame } = renderPhoto();
    interact();
    await waitFor(() => expect(mountLivingPhoto).toHaveBeenCalledTimes(1));
    act(() => {
      mountOptions().canvas.dispatchEvent(new Event('webglcontextlost'));
    });
    expect(container.querySelector('canvas')).toBeNull();
    finish(living);
    await waitFor(() => expect(living.destroy).toHaveBeenCalledTimes(1));
    expect(frame).not.toHaveAttribute('data-living');
  });

  it('ends the living photo when it leaves the page, and stops following the mode', async () => {
    const living = mounted();
    vi.mocked(mountLivingPhoto).mockResolvedValue(living);
    const { frame, unmount } = renderPhoto();
    interact();
    await waitFor(() => expect(frame).toHaveAttribute('data-living', 'on'));
    unmount();
    expect(living.destroy).toHaveBeenCalledTimes(1);
    document.documentElement.setAttribute('data-mode', 'dark');
    await flushObservers();
    expect(living.setHalo).not.toHaveBeenCalled();
  });

  it('stops waiting when it leaves the page before the first interaction', async () => {
    const { unmount } = renderPhoto();
    unmount();
    interact();
    await flushObservers();
    expect(canAnimate).not.toHaveBeenCalled();
    expect(mountLivingPhoto).not.toHaveBeenCalled();
  });

  it('ends a living photo that finished mounting after it left the page', async () => {
    const living = mounted();
    let finish: (value: MountedLivingPhoto) => void = () => undefined;
    vi.mocked(mountLivingPhoto).mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    const { unmount } = renderPhoto();
    interact();
    await waitFor(() => expect(mountLivingPhoto).toHaveBeenCalledTimes(1));
    unmount();
    finish(living);
    await waitFor(() => expect(living.destroy).toHaveBeenCalledTimes(1));
    document.documentElement.setAttribute('data-mode', 'dark');
    await flushObservers();
    expect(living.setHalo).not.toHaveBeenCalled();
  });
});

describe('LivingPhoto cut out, as on an island', () => {
  it('cutout preloads the map in light mode and sets data-mask=ready', async () => {
    vi.mocked(canAnimate).mockReturnValue(false);
    const preload = pendingPreload();
    const { image, frame } = renderPhoto({ cutout: true }, { loaded: false });
    expect(frame).toHaveAttribute('data-cutout', 'on');
    // The photo still comes first.
    expect(preloadImage).not.toHaveBeenCalled();
    loadPhoto(image);
    expect(preloadImage).toHaveBeenCalledExactlyOnceWith(
      window,
      DEPTH_SRC,
      expect.any(AbortSignal),
    );
    await act(async () => {
      preload.finish();
      await Promise.resolve();
    });
    expect(frame).toHaveAttribute('data-mask', 'ready');
    expect(frame).toHaveAttribute('data-cutout', 'on');
  });

  it('switches to the cut-out once data-mask=ready', async () => {
    vi.mocked(canAnimate).mockReturnValue(false);
    const preload = pendingPreload();
    const { frame } = renderPhoto({ cutout: true });
    // Until then the frame is "on" without a mask, which the styles draw as the card.
    expect(frame).toHaveAttribute('data-cutout', 'on');
    expect(frame).not.toHaveAttribute('data-mask');
    await act(async () => {
      preload.finish();
      await Promise.resolve();
    });
    expect(frame).toHaveAttribute('data-cutout', 'on');
    expect(frame).toHaveAttribute('data-mask', 'ready');
  });

  it('asks the renderer for a cut-out canvas', async () => {
    const { frame } = renderPhoto({ cutout: true });
    interact();
    await waitFor(() => expect(frame).toHaveAttribute('data-living', 'on'));
    expect(mountOptions().cutout).toBe(true);
  });

  it('does not ask for a cut-out canvas otherwise', async () => {
    const { frame } = renderPhoto();
    interact();
    await waitFor(() => expect(mountLivingPhoto).toHaveBeenCalledTimes(1));
    expect(mountOptions().cutout).toBe(false);
    expect(frame).not.toHaveAttribute('data-cutout');
  });

  it('cutout without a map renders data-cutout=card and no canvas', async () => {
    const { container, frame } = renderPhoto({ cutout: true, depthSrc: null });
    interact();
    await flushObservers();
    expect(frame).toHaveAttribute('data-cutout', 'card');
    expect(container.querySelector('canvas')).toBeNull();
    expect(preloadImage).not.toHaveBeenCalled();
  });

  it('cutout with Save-Data renders the card and never fetches the map', async () => {
    vi.mocked(readEnvironment).mockReturnValue({ ...ENVIRONMENT, saveData: true });
    const { container, frame } = renderPhoto({ cutout: true });
    interact();
    await flushObservers();
    expect(frame).toHaveAttribute('data-cutout', 'card');
    expect(frame).not.toHaveAttribute('data-mask');
    expect(container.querySelector('canvas')).toBeNull();
    expect(preloadImage).not.toHaveBeenCalled();
  });

  it('cutout falls back to the card when the map cannot be loaded', async () => {
    vi.mocked(preloadImage).mockRejectedValue(new Error('404'));
    const { container, frame } = renderPhoto({ cutout: true });
    interact();
    await waitFor(() => expect(frame).toHaveAttribute('data-cutout', 'card'));
    expect(frame).not.toHaveAttribute('data-mask');
    expect(container.querySelector('canvas')).toBeNull();
    expect(mountLivingPhoto).not.toHaveBeenCalled();
  });

  it('still lets go of its canvas and keeps the cut-out still photo, as an island flying away', async () => {
    const living = mounted();
    vi.mocked(mountLivingPhoto).mockResolvedValue(living);
    const props = {
      src: SRC,
      depthSrc: DEPTH_SRC,
      alt: ALT,
      sizes: '100vw',
      priority: true,
      className: 'page-photo',
    };
    const { container, frame, rerender } = renderPhoto({ cutout: true });
    interact();
    await waitFor(() => expect(frame).toHaveAttribute('data-living', 'on'));
    rerender(
      <div style={{ position: 'relative' }}>
        <LivingPhoto {...props} cutout still />
      </div>,
    );
    expect(living.destroy).toHaveBeenCalledTimes(1);
    expect(container.querySelector('canvas')).toBeNull();
    expect(frame).not.toHaveAttribute('data-living');
    // The mask stays: the bike leaves cut out, never as a card or on its white background.
    expect(frame).toHaveAttribute('data-cutout', 'on');
    expect(frame).toHaveAttribute('data-mask', 'ready');
    // Chosen again, it comes back to life: the still image shows until the new canvas has drawn.
    let finish: (value: MountedLivingPhoto) => void = () => undefined;
    vi.mocked(mountLivingPhoto).mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    rerender(
      <div style={{ position: 'relative' }}>
        <LivingPhoto {...props} cutout />
      </div>,
    );
    await waitFor(() => expect(mountLivingPhoto).toHaveBeenCalledTimes(2));
    expect(container.querySelectorAll('canvas')).toHaveLength(1);
    expect(frame).not.toHaveAttribute('data-living');
    finish(mounted());
    await waitFor(() => expect(frame).toHaveAttribute('data-living', 'on'));
  });

  it('still never mounts a canvas, and still cuts the bike out', async () => {
    const { container, frame } = renderPhoto({ cutout: true, still: true });
    interact();
    await waitFor(() => expect(frame).toHaveAttribute('data-mask', 'ready'));
    await flushObservers();
    expect(container.querySelector('canvas')).toBeNull();
    expect(mountLivingPhoto).not.toHaveBeenCalled();
  });

  it('cutout with reduced motion masks the still photo and mounts no canvas', async () => {
    vi.mocked(readEnvironment).mockReturnValue({ ...ENVIRONMENT, reducedMotion: true });
    vi.mocked(canAnimate).mockImplementation((environment) => !environment.reducedMotion);
    const { container, frame } = renderPhoto({ cutout: true });
    interact();
    await waitFor(() => expect(frame).toHaveAttribute('data-mask', 'ready'));
    await flushObservers();
    expect(frame).toHaveAttribute('data-cutout', 'on');
    expect(container.querySelector('canvas')).toBeNull();
    expect(mountLivingPhoto).not.toHaveBeenCalled();
  });
});

describe('the living photo styles', () => {
  const css = readFileSync(join(import.meta.dirname, 'living-photo.module.css'), 'utf8').replace(
    /\/\*[\s\S]*?\*\//g,
    '',
  );
  const rules = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].map(([, selector = '', body = '']) => ({
    selector: selector.trim(),
    body,
  }));

  /** Each selector of the rules a predicate picks, a selector list split into its parts. */
  const selectors = (pick: (rule: { selector: string; body: string }) => boolean) =>
    rules.filter(pick).flatMap(({ selector }) => selector.split(',').map((part) => part.trim()));
  const masks = () => selectors(({ body }) => body.includes('mask-image'));
  const shownGrounds = () =>
    selectors(({ selector, body }) => selector.includes('::before') && /opacity:\s*1;/.test(body));
  const CUT_OUT = ".frame[data-cutout='on'][data-mask='ready']";

  it('cut the bike out and show the halo only once the depth map is in', () => {
    expect(masks()).not.toHaveLength(0);
    expect(shownGrounds()).not.toHaveLength(0);
    for (const selector of [...masks(), ...shownGrounds()]) {
      expect(selector).toContain("[data-mask='ready']");
    }
  });

  it('keep the masks and halos of a frame that is not cut out to dark mode', () => {
    for (const selector of [...masks(), ...shownGrounds()]) {
      if (!selector.includes("[data-cutout='on']")) {
        expect(selector).toContain("[data-mode='dark']");
      }
    }
  });

  it("the cut-out mask rule is keyed on [data-cutout='on'][data-mask='ready'] in both modes", () => {
    expect(masks().filter((selector) => selector.includes("[data-cutout='on']"))).toEqual([
      `${CUT_OUT} .photo`,
    ]);
  });

  it('lay a shadow under a cut-out bike in both modes, never the halo', () => {
    const bodyOf = (selector: string) =>
      rules.find((rule) => rule.selector === selector)?.body ?? '';
    expect(bodyOf(`${CUT_OUT}::before`)).toContain('var(--color-living-photo-shadow)');
    expect(bodyOf(`:global(:root[data-mode='dark']) ${CUT_OUT}::before`)).toBe('');
    // The canvas draws its own once it takes over, in both modes.
    expect(bodyOf(".frame[data-cutout='on'][data-living='on']::before")).toContain('opacity: 0;');
  });

  it('lay the backdrop token under a living photo only, and nothing under a cut-out one', () => {
    const living = rules.filter(
      ({ selector, body }) => selector.endsWith("[data-living='on']") && /background:/.test(body),
    );
    expect(living.map(({ selector, body }) => [selector, body.trim()])).toEqual([
      [".frame[data-living='on']", 'background: var(--color-living-photo-backdrop);'],
      [".frame[data-cutout='on'][data-living='on']", 'background: transparent;'],
    ]);
    expect(rules.filter(({ body }) => body.includes('--color-living-photo-backdrop'))).toHaveLength(
      1,
    );
  });

  const bodyFor = (selector: string) =>
    rules.find((rule) => rule.selector === selector)?.body ?? '';
  const CARD_LOOK =
    ".frame[data-cutout='card'],\n.frame[data-cutout='on']:not([data-mask='ready'])";

  it('cut-out frame shows the card look before the mask is ready', () => {
    // One rule for the permanent card and for the wait, so the two cannot differ.
    expect(bodyFor(CARD_LOOK)).toContain('box-shadow: var(--shadow-island-card);');
    const shown = CARD_LOOK.split(',\n').map((selector) => `${selector}::after`);
    expect(bodyFor(shown.join(',\n'))).toContain('opacity: 1;');
    // The border lies over the photo and takes no room: the photo does not move when it fades, and
    // the cut-out bike fills the box the island was drawn for.
    const border = bodyFor('.frame[data-cutout]::after');
    expect(border).toContain('border: var(--space-island-card) solid var(--color-island-card);');
    expect(border).toContain('inset: 0;');
    expect(border).toContain('opacity: 0;');
    const frame = bodyFor('.frame[data-cutout]');
    expect(frame).not.toMatch(/border(-width|-color)?:/);
    expect(frame).toContain('border-radius: var(--radius-island-card);');
  });

  it('cross-fade the card into the cut-out, at once with reduced motion', () => {
    expect(bodyFor('.frame[data-cutout]')).toContain(
      'transition: box-shadow var(--duration-island-card) var(--ease-out);',
    );
    expect(bodyFor('.frame[data-cutout]::after')).toContain(
      'transition: opacity var(--duration-island-card) var(--ease-out);',
    );
    // The photo's own background fades with it, behind the mask.
    expect(bodyFor(".frame[data-cutout='on'] .photo")).toContain(
      'transition: --living-photo-card-fill var(--duration-island-card) var(--ease-out);',
    );
    expect(bodyFor(`${CUT_OUT} .photo`)).toContain('--living-photo-card-fill: 0;');
    const reduced = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'));
    expect(reduced).toMatch(
      /\.frame\[data-cutout\],\s*\.frame\[data-cutout\]::after,\s*\.frame\[data-cutout='on'\] \.photo \{\s*transition: none;/,
    );
  });

  it('let a scroller keep its sideways swipe', () => {
    const pans = rules.filter(({ body }) => body.includes('touch-action'));
    expect(pans.map(({ selector, body }) => [selector, body.trim()])).toEqual([
      ['.canvas', expect.stringMatching(/touch-action: pan-y;$/)],
      ['.frame[data-in-scroller] .canvas', 'touch-action: pan-x pan-y;'],
    ]);
  });
});

describe('the living photo tokens', () => {
  const tokens = readFileSync(join(import.meta.dirname, '../../../styles/tokens.css'), 'utf8');
  const token = (name: string, sheet = tokens) =>
    new RegExp(`${name}:\\s*([^;]+);`).exec(sheet)?.[1]?.trim();
  /** The dark block alone (the holiday themes' dark blocks only recolour the accent). */
  const dark = /:root\[data-mode='dark'\]\s*\{([^}]*)\}/.exec(tokens)?.[1] ?? '';

  it('fade a light-mode living photo to white, as studio photos are, and keep dark mode as it was', () => {
    // A white studio photo then keeps its tone as its own background fades out after the swap.
    expect(token('--color-living-photo-backdrop')).toBe('#ffffff');
    // Dark mode draws no photo background: the frame's own colour shows, as before.
    expect(token('--color-living-photo-backdrop', dark)).toBe('transparent');
  });

  it('give the renderer colours it can read (hex or rgb)', () => {
    for (const name of Object.values(GROUND_COLOR_TOKENS)) {
      const value = token(name);
      expect(value, name).toBeDefined();
      expect(parseCssColor(value ?? ''), name).not.toBeNull();
    }
  });

  it('keep the island card white paper in both modes', () => {
    expect(token('--color-island-card')).toBe('#ffffff');
    expect(token('--color-island-card', dark)).toBe('#f4f4f5');
    for (const name of [
      '--space-island-card',
      '--radius-island-card',
      '--shadow-island-card',
      '--duration-island-card',
    ]) {
      expect(token(name), name).toBeDefined();
    }
  });

  it("fade the CSS halo out as long as the canvas's own halo takes to fade in", () => {
    expect(token('--duration-living-photo-reveal')).toBe(`${REVEAL_S * 1000}ms`);
  });
});
