import { canAnimate, readEnvironment } from '@motorent/living-photo/capability';
import { mountLivingPhoto, type MountedLivingPhoto } from '@motorent/living-photo/mount';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { preloadImage } from '~/lib/browser/preload-image';
import type { ModelPhoto } from '~/lib/photos/model-photos';
import { LivingPosterBike, type LivingPosterBikeProps } from './living-poster-bike';

vi.mock('@motorent/living-photo/mount', () => ({ mountLivingPhoto: vi.fn() }));
vi.mock('@motorent/living-photo/capability', () => ({
  canAnimate: vi.fn(),
  readEnvironment: vi.fn(),
}));
vi.mock('~/lib/browser/preload-image', () => ({ preloadImage: vi.fn() }));

const PHOTO: ModelPhoto = {
  src: '/photos/bike-models/evo/red.jpg',
  depthSrc: '/photos/bike-models/evo/red.depth-1.png',
  width: 1200,
  height: 1000,
  color: 'RED',
};
const ALT = 'VinFast Evo, Red';
const DEFAULTS: LivingPosterBikeProps = {
  photo: PHOTO,
  box: { width: 1200, height: 1000, left: 120, top: 100, boxWidth: 960, boxHeight: 800 },
  alt: ALT,
  sizes: '100vw',
  hidden: false,
};

/** The bike on its poster, its photo loaded, as after the first paint. */
function renderBike(props: Partial<LivingPosterBikeProps> = {}) {
  const view = render(<LivingPosterBike {...DEFAULTS} {...props} />);
  const image = screen.getByAltText(ALT);
  Object.defineProperty(image, 'complete', { configurable: true, value: true });
  act(() => {
    fireEvent.load(image);
  });
  return { ...view, image, frame: image.parentElement };
}

function interact() {
  act(() => {
    window.dispatchEvent(new Event('pointermove'));
  });
}

const destroy = vi.fn<() => void>();
const MOUNTED: MountedLivingPhoto = { destroy, setHalo: vi.fn() };

beforeEach(() => {
  vi.mocked(readEnvironment).mockReturnValue({
    reducedMotion: false,
    saveData: false,
    webgl: true,
    deviceMemoryGb: 8,
  });
  vi.mocked(canAnimate).mockReturnValue(true);
  vi.mocked(mountLivingPhoto).mockResolvedValue(MOUNTED);
  vi.mocked(preloadImage).mockResolvedValue(undefined);
});

afterEach(() => {
  document.documentElement.removeAttribute('data-mode');
});

describe('LivingPosterBike', () => {
  it('is the page’s first photo: fetched at once and first', () => {
    const { image } = renderBike();
    expect(image).toHaveAttribute('loading', 'eager');
    expect(image).toHaveAttribute('fetchpriority', 'high');
  });

  it('loads no map at night for a device that may not animate: the poster has its own mask', async () => {
    document.documentElement.setAttribute('data-mode', 'dark');
    vi.mocked(canAnimate).mockReturnValue(false);
    const { container } = renderBike();
    interact();
    await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
    expect(preloadImage).not.toHaveBeenCalled();
    expect(container.querySelector('canvas')).toBeNull();
  });

  it('comes alive without its background, over a grey shadow at night too', async () => {
    document.documentElement.setAttribute('data-mode', 'dark');
    const { frame } = renderBike();
    interact();
    await waitFor(() => expect(frame).toHaveAttribute('data-living', 'on'));
    expect(vi.mocked(mountLivingPhoto).mock.calls[0]?.[0]).toMatchObject({
      cutout: true,
      // As its still photo, which the poster's mask cuts out twice (poster-bike.module.css).
      thinEdge: true,
      halo: 'shadow',
      depthUrl: PHOTO.depthSrc,
    });
  });

  it('gives its canvas up when another bike takes the poster', async () => {
    const { frame, container, rerender } = renderBike();
    interact();
    await waitFor(() => expect(frame).toHaveAttribute('data-living', 'on'));
    rerender(<LivingPosterBike {...DEFAULTS} hidden />);
    expect(destroy).toHaveBeenCalledOnce();
    expect(container.querySelector('canvas')).toBeNull();
    expect(frame).not.toHaveAttribute('data-living');
  });

  it('stays still when the bike’s place in the photo is not known', () => {
    renderBike({ box: null });
    interact();
    expect(readEnvironment).not.toHaveBeenCalled();
    expect(mountLivingPhoto).not.toHaveBeenCalled();
  });
});
