import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { canAnimate, readEnvironment } from '@motorent/living-photo/capability';
import { parseCssColor } from '@motorent/living-photo/css-color';
import { mountLivingPhoto, type MountedLivingPhoto } from '@motorent/living-photo/mount';
import { GROUND_COLOR_TOKENS, REVEAL_S, type Halo } from '@motorent/living-photo/renderer';
import { act, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import { LivingPhoto, type LivingPhotoProps } from './living-photo';

vi.mock('@motorent/living-photo/mount', () => ({ mountLivingPhoto: vi.fn() }));
vi.mock('@motorent/living-photo/capability', () => ({
  canAnimate: vi.fn(),
  readEnvironment: vi.fn(),
}));

const SRC = '/photos/bike-models/evo/p1.jpg';
const DEPTH_SRC = '/photos/bike-models/evo/p1.depth-a1.png';
const ALT = 'VinFast Evo';
/** The size next/image picked for the screen: the pixels the guest already sees. */
const CURRENT_SRC =
  'http://localhost:3000/_next/image?url=%2Fphotos%2Fbike-models%2Fevo%2Fp1.jpg&w=828&q=75';
const ENVIRONMENT = { reducedMotion: false, saveData: false, webgl: true, deviceMemoryGb: 8 };

function renderPhoto(props: Partial<LivingPhotoProps> = {}) {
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

/** Lets a MutationObserver deliver its records. */
const flushObservers = () => new Promise((resolve) => setTimeout(resolve, 0));

beforeEach(() => {
  vi.mocked(readEnvironment).mockReturnValue(ENVIRONMENT);
  vi.mocked(canAnimate).mockReturnValue(true);
  vi.mocked(mountLivingPhoto).mockResolvedValue(mounted());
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

  it('takes the canvas away and keeps the still image when the living photo cannot run', async () => {
    vi.mocked(mountLivingPhoto).mockResolvedValue(null);
    const { container, frame } = renderPhoto();
    interact();
    await waitFor(() => expect(mountLivingPhoto).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(container.querySelector('canvas')).toBeNull());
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

describe('the living photo tokens', () => {
  const tokens = readFileSync(join(import.meta.dirname, '../../../styles/tokens.css'), 'utf8');
  const token = (name: string) => new RegExp(`${name}:\\s*([^;]+);`).exec(tokens)?.[1]?.trim();

  it('give the renderer colours it can read (hex or rgb)', () => {
    for (const name of Object.values(GROUND_COLOR_TOKENS)) {
      const value = token(name);
      expect(value, name).toBeDefined();
      expect(parseCssColor(value ?? ''), name).not.toBeNull();
    }
  });

  it("fade the CSS halo out as long as the canvas's own halo takes to fade in", () => {
    expect(token('--duration-living-photo-reveal')).toBe(`${REVEAL_S * 1000}ms`);
  });
});
