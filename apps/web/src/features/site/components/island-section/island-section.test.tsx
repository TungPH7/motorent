import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { IslandLandmark } from '@motorent/contracts/fleet';
import type { PublicBikeModel } from '@motorent/contracts/public-site';
import { canAnimate, readEnvironment } from '@motorent/living-photo/capability';
import { mountLivingPhoto } from '@motorent/living-photo/mount';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { localeSettings, type Locale } from '~/config/i18n';
import { preloadImage } from '~/lib/browser/preload-image';
import { bikeModelFixture } from '~/testing/msw/public-api';
import { renderWithIntl } from '~/testing/render';
import { IslandSection } from './island-section';
import { ISLAND_LIMIT } from './use-island-bikes';
import { ISLAND_SWAP_MS } from './use-island-section';

vi.mock('@motorent/living-photo/mount', () => ({ mountLivingPhoto: vi.fn() }));
vi.mock('@motorent/living-photo/capability', () => ({
  canAnimate: vi.fn(),
  readEnvironment: vi.fn(),
}));
vi.mock('~/lib/browser/preload-image', () => ({ preloadImage: vi.fn() }));
vi.mock('~/i18n/navigation', async () =>
  (await import('~/testing/navigation-mock')).navigationMock(),
);

const BASE = 'https://photos.test/public/bike-models';
const ENVIRONMENT = { reducedMotion: false, saveData: false, webgl: true, deviceMemoryGb: 8 };

interface IslandOptions {
  depth?: boolean;
  island?: string | null;
  landmark?: IslandLandmark | null;
  type?: PublicBikeModel['type'];
  size?: { width: number | null; height: number | null };
}

/** A listed model with a cover photo (and its depth map), its island and its landmark. */
function islandModel(
  slug: string,
  name: string,
  {
    depth = true,
    island = `${BASE}/${slug}/island.jpg`,
    landmark = 'DRAGON_BRIDGE',
    type = 'SCOOTER',
    size = { width: 1600, height: 1200 },
  }: IslandOptions = {},
): PublicBikeModel {
  return bikeModelFixture({
    slug,
    name,
    type,
    photos: [
      {
        url: `${BASE}/${slug}/p1.jpg`,
        depthUrl: depth ? `${BASE}/${slug}/p1.depth-a1.png` : null,
        ...size,
        color: null,
      },
    ],
    island: island === null ? null : { url: island, width: 1600, height: 1200 },
    islandLandmark: landmark,
  });
}

const EVO = islandModel('evo', 'VinFast Evo', { type: 'ELECTRIC', landmark: 'DRAGON_BRIDGE' });
const LEAD = islandModel('lead', 'Honda Lead', { landmark: 'MY_KHE_BEACH' });
const SIRIUS = islandModel('sirius', 'Yamaha Sirius', { type: 'MANUAL', landmark: 'HAI_VAN_PASS' });
const VISION = islandModel('vision', 'Honda Vision', { landmark: 'SON_TRA_PENINSULA' });
const bikeNamed = (name: string) => islandModel(name.toLowerCase().replaceAll(' ', '-'), name);
const NOW = new Date('2026-12-13T06:00:00Z');
const NO_PHOTO = bikeModelFixture({ slug: 'air-blade', name: 'Honda Air Blade' });

function renderSection(models: readonly PublicBikeModel[], locale: Locale = 'en') {
  return renderWithIntl(<IslandSection models={models} locale={locale} now={NOW} />, { locale });
}

/** The island on show: not the one flying away. */
function currentIsland(container: HTMLElement): HTMLElement {
  const island = container.querySelector<HTMLElement>('[data-island][data-current]');
  if (island === null) throw new Error('no island on show');
  return island;
}

/** The frame of the living photo of the bike on the island on show. */
function currentFrame(container: HTMLElement, name: string): HTMLElement | null {
  return within(currentIsland(container)).getByRole('img', { name }).parentElement;
}

const bikeList = () => screen.getByRole('list', { name: 'Bikes' });
const choice = (name: string) => within(bikeList()).getByRole('button', { name });
const counter = (container: HTMLElement) =>
  container.querySelector('[data-counter]')?.textContent ?? null;

/** The first interaction: the living photo may load now. */
function interact() {
  act(() => {
    window.dispatchEvent(new Event('pointermove'));
  });
}

const flushObservers = () => new Promise((resolve) => setTimeout(resolve, 0));

beforeEach(() => {
  vi.mocked(readEnvironment).mockReturnValue(ENVIRONMENT);
  vi.mocked(canAnimate).mockReturnValue(true);
  vi.mocked(preloadImage).mockResolvedValue(undefined);
  vi.mocked(mountLivingPhoto).mockResolvedValue({ destroy: vi.fn(), setHalo: vi.fn() });
  // The still photos are in: a depth map may load at once.
  vi.spyOn(HTMLImageElement.prototype, 'complete', 'get').mockReturnValue(true);
});

afterEach(() => {
  vi.useRealTimers();
});

describe('IslandSection', () => {
  it('lists every listed model with a photo and marks the first as current', () => {
    const { container } = renderSection([EVO, NO_PHOTO, LEAD, SIRIUS]);
    expect(
      screen.getByRole('heading', { level: 2, name: 'Three bikes, three corners of Da Nang.' }),
    ).toBeInTheDocument();
    const choices = within(bikeList()).getAllByRole('button');
    // The api's order, without the model that has no photo.
    expect(choices).toHaveLength(3);
    expect(choices[0]).toHaveAccessibleName('VinFast Evo');
    expect(choices[0]).toHaveAccessibleDescription('Electric scooter · Dragon Bridge');
    expect(choices[1]).toHaveAccessibleName('Honda Lead');
    expect(choices[2]).toHaveAccessibleName('Yamaha Sirius');
    expect(choices.map((button) => button.getAttribute('aria-current'))).toEqual([
      'true',
      null,
      null,
    ]);
    // The first bike stands on its island, cut out, with its landmark on the stage.
    expect(
      within(currentIsland(container)).getByRole('img', { name: 'VinFast Evo' }),
    ).toBeVisible();
    expect(currentFrame(container, 'VinFast Evo')).toHaveAttribute('data-cutout', 'on');
    // On the stage the landmark says more: where in the city it is.
    expect(container.querySelector('[data-landmark]')).toHaveTextContent(
      'Dragon Bridge · Han River',
    );
    expect(screen.getByText('Our bikes today')).toBeInTheDocument();
    expect(counter(container)).toBe('01 / 03');
    expect(screen.getByRole('link', { name: 'See the bikes' })).toHaveAttribute('href', '/bikes');
    expect(screen.getByRole('link', { name: 'All prices and delivery' })).toHaveAttribute(
      'href',
      '/prices',
    );
  });

  it('leads with the mouse words on a fine pointer and the touch words elsewhere', () => {
    renderSection([EVO, LEAD]);
    expect(
      screen.getByRole('heading', { level: 2, name: 'Two bikes, two corners of Da Nang.' }),
    ).toBeInTheDocument();
    // Both are in the page; the stylesheet shows one by (pointer: fine).
    expect(
      screen.getByText(
        'Move over a bike and it moves with you. Pick another and fly to its island.',
      ),
    ).toHaveAttribute('data-pointer', 'fine');
    expect(screen.getByText(/^Tilt your phone or drag/)).toHaveAttribute('data-pointer', 'coarse');
  });

  it('hints how to look around, for the mouse and for a phone, under a bike that moves only', async () => {
    const { container, user } = renderSection([
      EVO,
      islandModel('lead', 'Honda Lead', { depth: false }),
    ]);
    expect(screen.getByText('Move over the bike to look around').parentElement).toHaveAttribute(
      'data-pointer',
      'fine',
    );
    expect(screen.getByText('Tilt your phone to look around').parentElement).toHaveAttribute(
      'data-pointer',
      'coarse',
    );
    const hint = container.querySelector('[data-hint]');
    // A map alone moves nothing: the hint waits for the living photo.
    expect(hint).toHaveAttribute('data-hint', 'off');
    interact();
    await waitFor(() => expect(hint).toHaveAttribute('data-hint', 'on'));
    // Lead has no depth map: it stands still, and nothing says otherwise.
    await user.click(screen.getByRole('button', { name: 'Next bike' }));
    expect(hint).toHaveAttribute('data-hint', 'off');
    await user.click(screen.getByRole('button', { name: 'Previous bike' }));
    await waitFor(() => expect(hint).toHaveAttribute('data-hint', 'on'));
  });

  it('never hints under a bike that cannot come alive, though it has a depth map', async () => {
    vi.mocked(mountLivingPhoto).mockResolvedValue(null);
    const { container } = renderSection([EVO, LEAD]);
    interact();
    await waitFor(() => expect(mountLivingPhoto).toHaveBeenCalled());
    await act(flushObservers);
    expect(container.querySelector('[data-hint]')).toHaveAttribute('data-hint', 'off');
  });

  it('takes the hint back when the living photo loses its canvas', async () => {
    const { container } = renderSection([EVO, LEAD]);
    const hint = container.querySelector('[data-hint]');
    interact();
    await waitFor(() => expect(hint).toHaveAttribute('data-hint', 'on'));
    act(() => {
      container.querySelector('canvas')?.dispatchEvent(new Event('webglcontextlost'));
    });
    expect(hint).toHaveAttribute('data-hint', 'off');
  });

  it('names each kind as the list does, in every type', () => {
    renderSection([EVO, LEAD, SIRIUS]);
    expect(choice('Honda Lead')).toHaveAccessibleDescription('Automatic scooter · My Khe Beach');
    expect(choice('Yamaha Sirius')).toHaveAccessibleDescription('Semi-automatic · Hai Van Pass');
  });

  it('keeps a bike’s name whole for a screen reader where a phone splits it', () => {
    renderSection([bikeNamed('Honda Air Blade'), bikeNamed('Vespa')]);
    // The make on one line, the rest on the next (island-section.module.css).
    const name = within(choice('Honda Air Blade')).getByText('Air Blade');
    expect(name.previousElementSibling).toHaveTextContent('Honda');
    expect(choice('Vespa')).toBeInTheDocument();
  });

  it('next shows the second model’s island, bike and landmark', async () => {
    const { container, user } = renderSection([EVO, LEAD, SIRIUS]);
    await user.click(screen.getByRole('button', { name: 'Next bike' }));
    const island = currentIsland(container);
    expect(island).toHaveAttribute('data-island', 'image');
    expect(island.querySelector('img[alt=""]')?.getAttribute('src')).toContain(
      encodeURIComponent('/photos/bike-models/lead/island.jpg'),
    );
    expect(within(island).getByRole('img', { name: 'Honda Lead' })).toBeInTheDocument();
    expect(container.querySelector('[data-landmark]')).toHaveTextContent('My Khe Beach');
    expect(choice('Honda Lead')).toHaveAttribute('aria-current', 'true');
    expect(choice('VinFast Evo')).not.toHaveAttribute('aria-current');
    expect(counter(container)).toBe('02 / 03');
    // The island it left flies away, out of reach of a screen reader and the keyboard.
    const leaving = container.querySelector('[data-island][data-motion="leave"]');
    expect(leaving).toHaveAttribute('aria-hidden', 'true');
    expect(leaving).toHaveAttribute('inert');
    expect(screen.queryByRole('img', { name: 'VinFast Evo' })).not.toBeInTheDocument();
    expect(island).toHaveAttribute('data-motion', 'enter');
    // A screen reader hears where it went.
    expect(screen.getByText('Honda Lead, 2 of 3')).toHaveAttribute('aria-live', 'polite');
  });

  it('picking a bike in the list flies to its island', async () => {
    const { container, user } = renderSection([EVO, LEAD, SIRIUS]);
    await user.click(choice('Yamaha Sirius'));
    expect(
      within(currentIsland(container)).getByRole('img', { name: 'Yamaha Sirius' }),
    ).toBeVisible();
    expect(choice('Yamaha Sirius')).toHaveAttribute('aria-current', 'true');
  });

  it('prev from the first wraps to the last', async () => {
    const { container, user } = renderSection([EVO, LEAD, SIRIUS]);
    await user.click(screen.getByRole('button', { name: 'Previous bike' }));
    expect(
      within(currentIsland(container)).getByRole('img', { name: 'Yamaha Sirius' }),
    ).toBeInTheDocument();
    expect(container.querySelector('[data-landmark]')).toHaveTextContent('Hai Van Pass');
    expect(choice('Yamaha Sirius')).toHaveAttribute('aria-current', 'true');
    expect(counter(container)).toBe('03 / 03');
  });

  it('clicking next three times quickly leaves one canvas and shows the last chosen bike', async () => {
    const live = { mounts: 0, destroyed: 0 };
    vi.mocked(mountLivingPhoto).mockImplementation(() => {
      live.mounts += 1;
      return Promise.resolve({
        destroy: () => {
          live.destroyed += 1;
        },
        setHalo: () => undefined,
      });
    });
    const { container } = renderSection([EVO, LEAD, SIRIUS, VISION]);
    interact();
    await waitFor(() =>
      expect(currentFrame(container, 'VinFast Evo')).toHaveAttribute('data-living', 'on'),
    );
    const next = screen.getByRole('button', { name: 'Next bike' });
    fireEvent.click(next);
    fireEvent.click(next);
    fireEvent.click(next);
    interact();
    await waitFor(() =>
      expect(currentFrame(container, 'Honda Vision')).toHaveAttribute('data-living', 'on'),
    );
    await flushObservers();
    // One canvas on the page, on the island on show; every earlier living photo is gone.
    const canvases = container.querySelectorAll('canvas');
    expect(canvases).toHaveLength(1);
    expect(currentIsland(container)).toContainElement(canvases[0] ?? null);
    expect(live.mounts).toBeGreaterThanOrEqual(2);
    expect(live.destroyed).toBe(live.mounts - 1);
    expect(vi.mocked(mountLivingPhoto).mock.lastCall?.[0].depthUrl).toBe(
      '/photos/bike-models/vision/p1.depth-a1.png',
    );
    expect(choice('Honda Vision')).toHaveAttribute('aria-current', 'true');
  });

  it('puts the islands that flew away away once they have fallen, still and out of reach', () => {
    vi.useFakeTimers();
    const { container } = renderSection([EVO, LEAD, SIRIUS]);
    const next = screen.getByRole('button', { name: 'Next bike' });
    fireEvent.click(next);
    fireEvent.click(next);
    const motions = () =>
      [...container.querySelectorAll<HTMLElement>('[data-island]')].map(
        (island) => island.dataset.motion ?? 'rest',
      );
    // In the list's order, so no island moves in the page.
    expect(motions()).toEqual(['leave', 'leave', 'enter']);
    act(() => {
      vi.advanceTimersByTime(ISLAND_SWAP_MS);
    });
    expect(motions()).toEqual(['away', 'away', 'enter']);
    for (const island of container.querySelectorAll('[data-motion="away"]')) {
      expect(island).toHaveAttribute('aria-hidden', 'true');
      expect(island).toHaveAttribute('inert');
    }
    expect(
      within(currentIsland(container)).getByRole('img', { name: 'Yamaha Sirius' }),
    ).toBeVisible();
  });

  it('a bike chosen again comes back cut out at once, never as a card first', async () => {
    const { container } = renderSection([EVO, LEAD]);
    interact();
    await waitFor(() =>
      expect(currentFrame(container, 'VinFast Evo')).toHaveAttribute('data-living', 'on'),
    );
    const frame = currentFrame(container, 'VinFast Evo');
    fireEvent.click(screen.getByRole('button', { name: 'Next bike' }));
    await waitFor(() => expect(container.querySelector('[data-motion="away"]')).not.toBeNull());
    // Put away: no canvas, its mask kept.
    expect(frame).not.toHaveAttribute('data-living');
    expect(frame).toHaveAttribute('data-mask', 'ready');
    fireEvent.click(screen.getByRole('button', { name: 'Previous bike' }));
    // The same photo, still cut out: its mask is ready from the first frame back.
    expect(currentFrame(container, 'VinFast Evo')).toBe(frame);
    expect(frame).toHaveAttribute('data-mask', 'ready');
    await waitFor(() => expect(frame).toHaveAttribute('data-living', 'on'));
    expect(container.querySelectorAll('canvas')).toHaveLength(1);
  });

  it('a model without an island image shows the sky stage', () => {
    const { container } = renderSection([
      islandModel('evo', 'VinFast Evo', { island: null }),
      // An island the site may not serve is no island either.
      islandModel('lead', 'Honda Lead', { island: 'https://elsewhere.test/bike-models/i.jpg' }),
    ]);
    const island = currentIsland(container);
    expect(island).toHaveAttribute('data-island', 'sky');
    expect(island.querySelector('img[alt=""]')).toBeNull();
    expect(within(island).getByRole('img', { name: 'VinFast Evo' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Next bike' }));
    expect(currentIsland(container)).toHaveAttribute('data-island', 'sky');
    expect(currentIsland(container).querySelector('img[alt=""]')).toBeNull();
  });

  it.each(['png', 'webp'])('shows an island cut-out stored as a .%s', (extension) => {
    const island = `${BASE}/evo/island.${extension}`;
    const { container } = renderSection([islandModel('evo', 'VinFast Evo', { island })]);
    const shown = currentIsland(container);
    expect(shown).toHaveAttribute('data-island', 'image');
    expect(shown.querySelector('img[alt=""]')?.getAttribute('src')).toContain(
      encodeURIComponent(`/bike-models/evo/island.${extension}`),
    );
  });

  it('a model without a depth map shows the white card', async () => {
    const { container } = renderSection([islandModel('evo', 'VinFast Evo', { depth: false })]);
    interact();
    await flushObservers();
    expect(currentFrame(container, 'VinFast Evo')).toHaveAttribute('data-cutout', 'card');
    expect(container.querySelector('canvas')).toBeNull();
    expect(mountLivingPhoto).not.toHaveBeenCalled();
  });

  it('gives the bike a box of its photo’s ratio, the island’s when the size is not known', () => {
    const { container } = renderSection([
      islandModel('evo', 'VinFast Evo', { size: { width: 1200, height: 1000 } }),
      islandModel('lead', 'Honda Lead', { size: { width: null, height: null } }),
    ]);
    expect(currentFrame(container, 'VinFast Evo')?.parentElement).toHaveStyle({
      '--island-bike-ratio': '1200 / 1000',
    });
    fireEvent.click(screen.getByRole('button', { name: 'Next bike' }));
    // No ratio of its own: the stylesheet's --ratio-island.
    expect(currentFrame(container, 'Honda Lead')?.parentElement?.style.length).toBe(0);
  });

  it('omits the landmark line when islandLandmark is null', () => {
    const { container } = renderSection([
      islandModel('evo', 'VinFast Evo', { type: 'ELECTRIC', landmark: null }),
      LEAD,
    ]);
    expect(choice('VinFast Evo')).toHaveAccessibleDescription('Electric scooter');
    expect(choice('Honda Lead')).toHaveAccessibleDescription('Automatic scooter · My Khe Beach');
    expect(container.querySelector('[data-landmark]')).toBeNull();
  });

  it.each([
    [{ status: 'MAINTENANCE', availableFrom: null }, 'In maintenance'],
    [{ status: 'BACK_ON', availableFrom: '2026-12-13' }, 'Rented out, back today'],
    [{ status: 'BACK_ON', availableFrom: null }, 'Rented out'],
  ] as const)(
    'says so when the bike on show has no bike today: %o',
    async (availability, words) => {
      const { container, user } = renderSection([EVO, { ...LEAD, availability }]);
      // Nothing on a bike that is free today.
      expect(container.querySelector('[data-tone]')).toBeNull();
      await user.click(screen.getByRole('button', { name: 'Next bike' }));
      expect(container.querySelector('[data-tone]')?.textContent.trim()).toBe(words);
    },
  );

  it('counter uses the locale’s digits (ja)', () => {
    // Every number format the page asks for, passed on to the real one.
    const RealNumberFormat = Intl.NumberFormat;
    const asked: [Intl.LocalesArgument, Intl.NumberFormatOptions | undefined][] = [];
    vi.spyOn(Intl, 'NumberFormat').mockImplementation(function (
      locales?: Intl.LocalesArgument,
      options?: Intl.NumberFormatOptions,
    ) {
      asked.push([locales, options]);
      return new RealNumberFormat(locales, options);
    });
    const { container } = renderSection([EVO, LEAD, SIRIUS], 'ja');
    const digits = new RealNumberFormat(localeSettings.ja.languageTag, {
      minimumIntegerDigits: 2,
    });
    expect(counter(container)).toBe(`${digits.format(1)} / ${digits.format(3)}`);
    // Written by the page's language, two digits: never padded by hand.
    expect(asked).toContainEqual([
      localeSettings.ja.languageTag,
      expect.objectContaining({ minimumIntegerDigits: 2 }),
    ]);
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('ダナン');
    expect(container.querySelector('[data-landmark]')).toHaveTextContent('ドラゴン橋');
  });

  it(`shows at most ${ISLAND_LIMIT} bikes`, () => {
    const models = Array.from({ length: ISLAND_LIMIT + 2 }, (_, index) =>
      islandModel(`model-${index}`, `Model ${index}`),
    );
    renderSection(models);
    expect(within(bikeList()).getAllByRole('button')).toHaveLength(ISLAND_LIMIT);
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(
      'Six bikes, six corners of Da Nang.',
    );
  });

  it('renders nothing without a listed model that has a photo', () => {
    const { container } = renderSection([NO_PHOTO]);
    expect(container).toBeEmptyDOMElement();
  });
});

describe('the island section styles', () => {
  const css = readFileSync(join(import.meta.dirname, 'island-section.module.css'), 'utf8').replace(
    /\/\*[\s\S]*?\*\//g,
    '',
  );
  const tokens = readFileSync(
    join(import.meta.dirname, '../home-page/home-tokens.module.css'),
    'utf8',
  );

  it('swap the islands in the time the section waits before dropping the old one', () => {
    expect(tokens).toContain(`--duration-island: ${ISLAND_SWAP_MS}ms;`);
  });

  it('stand the bike where the uploaded island images are drawn for', () => {
    // A2's tokens.css carries the same three values (bike-model-island.test.tsx).
    expect(tokens).toContain('--ratio-island: 164 / 125;');
    expect(tokens).toContain('--island-bike-width: 60%;');
    expect(tokens).toContain('--island-bike-bottom: 30%;');
  });

  it('stand the thumb’s bike on its island with the stage’s own values', () => {
    const thumb = readFileSync(
      join(import.meta.dirname, '../island-thumb/island-thumb.module.css'),
      'utf8',
    );
    for (const rule of [
      'inline-size: var(--island-bike-width);',
      'inset-block-end: var(--island-bike-bottom);',
      'aspect-ratio: var(--island-bike-ratio, var(--ratio-island));',
    ]) {
      expect(css).toContain(rule);
      expect(thumb).toContain(rule);
    }
  });

  it('take the hint back with reduced motion: the bike stands still', () => {
    const reduced = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'));
    expect(reduced).toMatch(/\.hint \{\s*visibility: hidden;/);
  });

  it('swap at once and stop the float with reduced motion', () => {
    const reduced = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'));
    expect(reduced).not.toBe(css);
    expect(reduced).toMatch(/\[data-motion='leave'\]\s*\{[^}]*display: none;/);
    expect(reduced).toMatch(/animation: none;/);
  });

  it('stand a bike shown as its card on the island as a smaller, tilted postcard, and only then', () => {
    const card = /\.bike:has\(([^{]*)\)\s*\{([^}]*)\}/.exec(css);
    // The card look of living-photo.module.css: for good, or until the depth map is in.
    expect(card?.[1]).toBe("> [data-cutout='card'], > [data-cutout='on']:not([data-mask='ready'])");
    expect(card?.[2]).toContain('scale: var(--island-card-share);');
    expect(card?.[2]).toContain('rotate: var(--island-card-tilt);');
    // Its foot stays on the island's surface, and it grows into the cut-out with the card's fade.
    const bike = /\.bike \{([^}]*)\}/.exec(css)?.[1] ?? '';
    expect(bike).toContain('transform-origin: 50% 100%;');
    expect(bike).toMatch(/scale var\(--duration-island-card\)/);
    expect(bike).toMatch(/rotate var\(--duration-island-card\)/);
    // Nothing else scales or turns the bike: a cut-out bike stands at full size, upright.
    expect(css.match(/\b(scale|rotate):/g)).toHaveLength(2);
    // At most ~64 % of the box, a small angle; the tilt stays with reduced motion (no animation).
    expect(Number(/--island-card-share: ([\d.]+);/.exec(tokens)?.[1])).toBeLessThanOrEqual(0.64);
    expect(
      Math.abs(Number(/--island-card-tilt: (-?[\d.]+)deg;/.exec(tokens)?.[1] ?? 'NaN')),
    ).toBeLessThanOrEqual(5);
    const reduced = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'));
    expect(reduced).toMatch(/\.bike,\s*\.bike::before \{\s*transition: none;\s*\}/);
    expect(reduced).not.toMatch(/rotate|scale:/);
  });

  it('never clip the card shadow round the bike, nor give its box a background', () => {
    const bike = /\.bike \{([^}]*)\}/.exec(css)?.[1] ?? '';
    expect(bike).toContain('aspect-ratio: var(--island-bike-ratio, var(--ratio-island));');
    expect(bike).toContain('border-radius: var(--radius-island-card);');
    expect(bike).not.toMatch(/overflow|background/);
  });
});
