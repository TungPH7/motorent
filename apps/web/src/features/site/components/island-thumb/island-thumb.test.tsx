import { readEnvironment } from '@motorent/living-photo/capability';
import { act, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { preloadImage } from '~/lib/browser/preload-image';
import { IslandThumb, type IslandThumbProps } from './island-thumb';

vi.mock('@motorent/living-photo/capability', () => ({ readEnvironment: vi.fn() }));
vi.mock('~/lib/browser/preload-image', () => ({ preloadImage: vi.fn() }));

const PHOTO = { src: '/photos/evo/p1.jpg', depthSrc: '/photos/evo/depth.png', ratio: '984 / 900' };
const ENVIRONMENT = { reducedMotion: false, saveData: false, webgl: true, deviceMemoryGb: 8 };
const ISLAND = { src: '/photos/evo/island.webp' };

function renderThumb(props: Partial<IslandThumbProps> = {}) {
  const { container } = render(<IslandThumb photo={PHOTO} island={ISLAND} {...props} />);
  const thumb = container.querySelector<HTMLElement>('[data-thumb]');
  if (thumb === null) throw new Error('no thumb');
  return { container, thumb };
}

beforeEach(() => {
  vi.mocked(readEnvironment).mockReturnValue(ENVIRONMENT);
  vi.mocked(preloadImage).mockResolvedValue(undefined);
  vi.spyOn(HTMLImageElement.prototype, 'complete', 'get').mockReturnValue(true);
});

afterEach(() => {
  vi.mocked(preloadImage).mockReset();
});

describe('IslandThumb', () => {
  it('stands the bike on its island, cut out by a small copy of its depth map', async () => {
    const { container, thumb } = renderThumb();
    expect(thumb).toHaveAttribute('data-thumb', 'island');
    expect(container.querySelectorAll('img')).toHaveLength(2);
    await waitFor(() => expect(thumb).toHaveAttribute('data-mask', 'ready'));
    // Resized by the site, never the full map.
    const [, url] = vi.mocked(preloadImage).mock.lastCall ?? [];
    expect(url).toMatch(/^\/_next\/image\?/);
    expect(url).toContain(encodeURIComponent(PHOTO.depthSrc));
    expect(container.innerHTML).toContain('--island-thumb-mask');
    expect(container.querySelector('canvas')).toBeNull();
  });

  it('asks for the map only once the photo is in', async () => {
    vi.spyOn(HTMLImageElement.prototype, 'complete', 'get').mockReturnValue(false);
    const { container, thumb } = renderThumb();
    expect(preloadImage).not.toHaveBeenCalled();
    const bike = container.querySelector(`img[src*="${encodeURIComponent(PHOTO.src)}"]`);
    if (bike === null) throw new Error('no bike');
    fireEvent.load(bike);
    await waitFor(() => expect(thumb).toHaveAttribute('data-mask', 'ready'));
  });

  it.each([
    ['an island image', { island: null }],
    ['a depth map', { photo: { ...PHOTO, depthSrc: null } }],
  ])('keeps the plain photo without %s', async (_, props) => {
    const { container, thumb } = renderThumb(props);
    await act(() => Promise.resolve());
    expect(thumb).toHaveAttribute('data-thumb', 'photo');
    expect(container.querySelectorAll('img')).toHaveLength(1);
    expect(preloadImage).not.toHaveBeenCalled();
  });

  it('keeps the plain photo, and loads no map, on a connection that saves data', async () => {
    vi.mocked(readEnvironment).mockReturnValue({ ...ENVIRONMENT, saveData: true });
    const { container, thumb } = renderThumb();
    await act(() => Promise.resolve());
    expect(thumb).toHaveAttribute('data-thumb', 'photo');
    expect(container.querySelectorAll('img')).toHaveLength(1);
    expect(preloadImage).not.toHaveBeenCalled();
  });

  it('falls back to the plain photo when the map cannot load', async () => {
    vi.mocked(preloadImage).mockRejectedValue(new Error('missing'));
    const { container, thumb } = renderThumb();
    await waitFor(() => expect(thumb).toHaveAttribute('data-thumb', 'photo'));
    expect(container.querySelectorAll('img')).toHaveLength(1);
  });
});
