import { join } from 'node:path';
import type { PublicBikeModel, PublicSite } from '@motorent/contracts/public-site';
import { act, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { locales, type Locale } from '~/config/i18n';
import type * as FirstView from '~/lib/browser/use-first-view';
import { useFirstView, type Reveal } from '~/lib/browser/use-first-view';
import { blocks, readCss, rulesOf, without } from '~/testing/css-blocks';
import { bikeModelFixture, modelPhotoFixture, siteFixture } from '~/testing/msw/public-api';
import { renderWithIntl } from '~/testing/render';
import { ShopDoorRating } from './shop-door-rating';
import { RATING_COUNT_MS } from './use-rating-count';
import { useShopDoorRating } from './use-shop-door-rating';

/** Where the frame's reveals stand (the hook has its own test): still, unless a test says so. */
vi.mock('~/lib/browser/use-first-view', async (importOriginal) => ({
  ...(await importOriginal<typeof FirstView>()),
  useFirstView: vi.fn(),
}));
const revealAs = (reveal: Reveal) =>
  vi.mocked(useFirstView).mockReturnValue({ ref: { current: null }, reveal });

const SPRITE = '/story-objects.svg?v=0123abcd';
const REVIEWS = 'https://g.page/r/example/review';
const PHOTO = modelPhotoFixture('https://photos.test/public/bike-models/evo/p1.jpg');
const TITLE = 'Ask the riders who came before.';

interface FrameProps {
  site: PublicSite;
  models: readonly PublicBikeModel[];
  locale: Locale;
}

/** The frame as the home story builds it: words on the server, the view on the client. */
function Frame({ site, models, locale }: FrameProps) {
  const props = useShopDoorRating(site, models, locale);
  return props && <ShopDoorRating {...props} spriteUrl={SPRITE} />;
}

const frame = (
  site: Partial<PublicSite> = {},
  { models = [], locale = 'en' }: Partial<Omit<FrameProps, 'site'>> = {},
) => (
  <Frame
    site={siteFixture({
      googleRating: { stars: 4.8, reviewCount: 120 },
      googleReviewUrl: REVIEWS,
      ...site,
    })}
    models={models}
    locale={locale}
  />
);
const show = (...args: Parameters<typeof frame>) =>
  renderWithIntl(frame(...args), { locale: args[1]?.locale ?? 'en' });

const score = () => document.querySelector('[data-score]')?.textContent;
/** Set in figures of one width, as while it counts. */
const isCounting = () => document.querySelector('[data-score][data-counting]') !== null;
/** The digits whose room the count keeps. */
const finalRoom = () =>
  document.querySelector('[data-score]')?.parentElement?.getAttribute('data-final');

beforeEach(() => {
  revealAs('still');
});

describe('ShopDoorRating', () => {
  it('is a section named by its title, with the lead', () => {
    show();
    const section = screen.getByRole('region', { name: TITLE });
    expect(within(section).getByRole('heading', { level: 2 })).toBeInTheDocument();
    expect(section).toHaveTextContent('Our score on Google, with every review open to read.');
  });

  it('null without a rating', () => {
    const { container } = show({ googleRating: null });
    expect(container).toBeEmptyDOMElement();
  });

  it('the decal tells screen readers the score and count in the language', () => {
    const { unmount } = show();
    const decal = screen.getByRole('img', {
      name: 'Rated 4.8 out of 5 on Google from 120 reviews',
    });
    // The numbers on it are for the eye: the label says them once.
    expect(decal).toHaveTextContent('RATED ONGoogle4.8120 reviews');
    expect(decal.firstElementChild).toHaveAttribute('aria-hidden', 'true');
    expect(decal.children).toHaveLength(1);
    unmount();

    const one = show({ googleRating: { stars: 5, reviewCount: 1 } });
    expect(screen.getByRole('img')).toHaveAccessibleName(
      'Rated 5.0 out of 5 on Google from 1 review',
    );
    one.unmount();

    for (const locale of locales) {
      const view = show({ googleRating: { stars: 4.8, reviewCount: 1200 } }, { locale });
      const name = screen.getByRole('img').getAttribute('aria-label');
      expect(name, locale).toContain(new Intl.NumberFormat(locale).format(4.8));
      expect(name, locale).toContain(new Intl.NumberFormat(locale).format(1200));
      expect(name, locale).toContain('Google');
      view.unmount();
    }
  });

  it('fills the stars to the score', () => {
    const { container } = show({ googleRating: { stars: 3.4, reviewCount: 12 } });
    const stars = container.querySelector('[data-stars]');
    expect(stars).toHaveStyle({ '--rating-fill': '68%' });
    const rows = [...(stars?.querySelectorAll('svg') ?? [])];
    expect(rows).toHaveLength(2);
    for (const row of rows) {
      expect(row.querySelectorAll(`use[href="${SPRITE}#star"]`)).toHaveLength(5);
    }
  });

  it('leads to the reviews in a new tab', () => {
    show();
    const link = screen.getByRole('link', { name: 'Read the reviews on Google' });
    expect(link).toHaveAttribute('href', REVIEWS);
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener');
  });

  it('no button without a review link, nor a word about open reviews', () => {
    for (const locale of locales) {
      const linked = show({}, { locale });
      const lead = linked.container.querySelector('h2 + p')?.textContent;
      linked.unmount();
      const { container, unmount } = show({ googleReviewUrl: '' }, { locale });
      expect(screen.queryByRole('link')).not.toBeInTheDocument();
      expect(container.querySelector('h2 + p')?.textContent, locale).not.toBe(lead);
      unmount();
    }
    show({ googleReviewUrl: '' });
    expect(screen.getByText('This is our score on Google.')).toBeInTheDocument();
  });

  it("writes the shop's name in neon over its trade, for the eye only", () => {
    const { container } = show({ shortName: 'Tiệm Thử', shopName: 'Tiệm Thử Đà Nẵng' });
    const neon = container.querySelector('[data-neon]');
    expect(neon).toHaveAttribute('aria-hidden', 'true');
    expect(neon).toHaveTextContent('TIỆM THỬMOTORBIKE RENTAL');
  });

  it('no neon name line with an empty shop name', () => {
    const { container } = show({ shortName: '', shopName: '' });
    const neon = container.querySelector('[data-neon]');
    expect(neon?.children).toHaveLength(1);
    expect(neon).toHaveTextContent(/^MOTORBIKE RENTAL$/);
  });

  it('sets a longer shop name smaller, down to a size that still reads', () => {
    const scaleOf = (shortName: string) => {
      const { container, unmount } = show({ shortName });
      const name = container.querySelector<HTMLElement>('[data-neon-name]');
      const scale = Number(name?.style.getPropertyValue('--neon-scale'));
      unmount();
      return scale;
    };
    expect(scaleOf('Motorent')).toBe(1);
    const longer = scaleOf('Da Nang Easy Riders');
    expect(longer).toBeLessThan(1);
    expect(scaleOf('A shop with a name of thirty l')).toBeLessThan(longer);
    expect(scaleOf('A'.repeat(80))).toBe(scaleOf('A'.repeat(60)));
    expect(scaleOf('A'.repeat(80))).toBeGreaterThan(0.5);
  });

  it("shows the hero model's cover behind the glass, for the eye only", () => {
    const { container } = show(
      {},
      {
        models: [
          bikeModelFixture({
            photos: [modelPhotoFixture('https://photos.test/public/a/lead.jpg')],
          }),
          bikeModelFixture({
            slug: 'evo',
            type: 'ELECTRIC',
            photos: [{ ...PHOTO, width: 984, height: 900 }],
          }),
        ],
      },
    );
    const bike = container.querySelector('[data-bike-behind] img');
    expect(bike).toHaveAttribute('alt', '');
    expect(bike).toHaveAttribute('loading', 'lazy');
    expect(bike?.getAttribute('src')).toContain(encodeURIComponent('/photos/bike-models/evo/p1'));
    expect(bike?.getAttribute('sizes')).toBeTruthy();
    expect(bike?.closest('[aria-hidden="true"]')).toBeInTheDocument();
    // A box of the photo's own shape: nothing moves when it loads.
    const box = container.querySelector<HTMLElement>('[data-bike-behind]');
    expect(box?.style.getPropertyValue('--rating-bike-ratio')).toBe('984 / 900');
  });

  it('cuts the bike out with its depth map, a still picture; without one it is tinted glass', () => {
    const depthUrl = 'https://photos.test/public/bike-models/evo/p1.depth-a1.png';
    const cut = show({}, { models: [bikeModelFixture({ photos: [{ ...PHOTO, depthUrl }] })] });
    const box = cut.container.querySelector<HTMLElement>('[data-bike-behind]');
    expect(box?.style.getPropertyValue('--living-photo-depth')).toBe(
      'url("/photos/bike-models/evo/p1.depth-a1.png")',
    );
    // The map is not in yet (jsdom loads no picture): the whole photo, multiplied into the glass.
    expect(box).not.toHaveAttribute('data-mask');
    expect(cut.container.querySelector('canvas')).toBeNull();
    cut.unmount();

    const { container } = show({}, { models: [bikeModelFixture({ photos: [PHOTO] })] });
    const whole = container.querySelector<HTMLElement>('[data-bike-behind]');
    expect(whole).not.toHaveAttribute('data-mask');
    expect(whole?.style.getPropertyValue('--living-photo-depth')).toBe('');
  });

  it('no bike behind the glass without a model photo', () => {
    const { container } = show({}, { models: [bikeModelFixture()] });
    expect(container.querySelector('[data-bike-behind]')).toBeNull();
    expect(container.querySelector('img')).toBeNull();
  });

  it("hangs the shop's own sign on the door, in the language and in Vietnamese", () => {
    const { container, unmount } = show();
    const sign = container.querySelector('[data-sign]');
    expect(sign).toHaveAttribute('aria-hidden', 'true');
    expect(sign).toHaveTextContent('OPENMỞ CỬA');
    expect(sign?.querySelector('use')).toHaveAttribute('href', `${SPRITE}#sign-cord`);
    unmount();

    for (const locale of locales) {
      const view = show({}, { locale });
      const own = view.container.querySelector('[data-sign] [lang="vi"]');
      expect(own, locale).toHaveTextContent(/^MỞ CỬA$/);
      expect(own?.previousElementSibling?.textContent, locale).not.toBe('MỞ CỬA');
      view.unmount();
    }
  });
});

describe('the score', () => {
  /** The frames asked for and not run yet, by their handle. */
  let frames: Map<number, FrameRequestCallback>;
  let asked: number;
  /** Runs the frame that is waiting, at this time. */
  const frameAt = (now: number) =>
    act(() => {
      const waiting = [...frames.values()];
      frames.clear();
      for (const run of waiting) run(now);
    });

  beforeEach(() => {
    frames = new Map();
    asked = 0;
    vi.stubGlobal('requestAnimationFrame', (run: FrameRequestCallback) => {
      asked += 1;
      frames.set(asked, run);
      return asked;
    });
    vi.stubGlobal('cancelAnimationFrame', (handle: number) => frames.delete(handle));
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shows the final score while still: with reduced motion, and before the script can tell', () => {
    show();
    expect(score()).toBe('4.8');
    expect(isCounting()).toBe(false);
    expect(frames.size).toBe(0);
  });

  it('counts from 0 to the score once seen', () => {
    revealAs('armed');
    const { rerender, unmount } = show({}, { locale: 'fr' });
    expect(score()).toBe('0,0');
    expect(frames.size).toBe(0);

    revealAs('seen');
    rerender(frame({}, { locale: 'fr' }));
    const seen: string[] = [];
    for (let at = 0; at <= RATING_COUNT_MS; at += RATING_COUNT_MS / 10) {
      frameAt(1000 + at);
      seen.push(score() ?? '');
      expect(isCounting()).toBe(score() !== '4,8');
      expect(finalRoom()).toBe('4,8');
    }
    expect(seen[0]).toBe('0,0');
    expect(seen.at(-1)).toBe('4,8');
    // One digit, a comma, one digit all the way up, in figures of one width until it rests.
    for (const text of seen) expect(text).toMatch(/^\d,\d$/);
    const values = seen.map((text) => Number(text.replace(',', '.')));
    expect(values).toEqual([...values].sort((a, b) => a - b));
    expect(values[5]).toBeGreaterThan(0);
    expect(values[2]).toBeLessThan(4.8);
    // Then it rests, and does not count again.
    expect(frames.size).toBe(0);
    rerender(frame({}, { locale: 'fr' }));
    expect(frames.size).toBe(0);
    unmount();
  });

  it('stops counting when the frame goes', () => {
    revealAs('seen');
    const { unmount } = show();
    frameAt(1000);
    expect(frames.size).toBe(1);
    unmount();
    expect(frames.size).toBe(0);
  });
});

describe('the shop door styles', () => {
  const css = readCss(join(import.meta.dirname, 'shop-door-rating.module.css'));
  const tokens = readCss(join(import.meta.dirname, '../home-story/story-tokens.module.css'));
  const MOTION = '@media (prefers-reduced-motion: no-preference)';
  const HOVER = '@media (hover: hover) and (prefers-reduced-motion: no-preference)';
  const still = without(without(without(css, '@keyframes'), MOTION), HOVER);
  const motion = blocks(css, MOTION).join('\n');
  const hover = blocks(css, HOVER).join('\n');

  it('RATING_COUNT_MS equals --story-duration-count', () => {
    expect(tokens).toContain(`--story-duration-count: ${RATING_COUNT_MS}ms;`);
  });

  it("the sign's swing and the reflection sit inside the motion and hover queries", () => {
    // Without motion the stars are filled, the sign hangs and the glass is still.
    expect(still).not.toMatch(/animation|transition|data-reveal|:hover/);
    expect(rulesOf(still, '.starsFill')).toMatch(/clip-path:[^;]*var\(--rating-fill\)/);
    expect(rulesOf(motion, ".decal[data-reveal='armed'] .starsFill")).toMatch(/clip-path:/);
    expect(rulesOf(motion, ".decal[data-reveal='seen'] .starsFill")).toMatch(
      /animation:[^;]*var\(--story-duration-count\)[^;]*\bboth;/,
    );
    const swing = rulesOf(motion, ".sign[data-reveal='seen']");
    expect(swing).toMatch(/animation:[^;]*var\(--story-duration-swing\)/);
    expect(swing).not.toMatch(/infinite/);
    expect(rulesOf(hover, '.door:hover .reflectionWide')).toMatch(/transform:/);
    expect(rulesOf(hover, '.reflectionWide')).toMatch(
      /transition:\s*transform var\(--story-duration-reflection\)/,
    );
  });

  it('animates transform and clip-path only', () => {
    const animated = blocks(css, '@keyframes').flatMap((frames) =>
      [...frames.matchAll(/([\w-]+)\s*:[^;{}]*;/g)].map(([, name]) => name),
    );
    expect([...new Set(animated)].sort()).toEqual(['clip-path', 'transform']);
  });

  it("the counting score moves nothing: figures of one width, from the final score's start", () => {
    expect(rulesOf(still, '.score')).toMatch(/inline-size:\s*var\(--story-size-score\);/);
    expect(rulesOf(still, '.score::before')).toMatch(/content:\s*attr\(data-final\);/);
    expect(rulesOf(still, '.score::before')).toMatch(/visibility:\s*hidden;/);
    expect(rulesOf(still, '.digits')).toMatch(/text-align:\s*start;/);
    expect(rulesOf(still, '.digits[data-counting]')).toMatch(
      /font-variant-numeric:\s*tabular-nums;/,
    );
    // At rest the board's own figures.
    expect(rulesOf(still, '.digits')).not.toMatch(/font-variant-numeric/);
  });

  it('the cut-out bike is the photo itself behind the glass, a photo with a background its tint', () => {
    expect(rulesOf(still, '.bike')).toMatch(/mix-blend-mode:\s*multiply;/);
    expect(rulesOf(still, ".bike[data-mask='ready']")).toMatch(/mix-blend-mode:\s*normal;/);
    expect(rulesOf(still, ".bike[data-mask='ready'] .bikePhoto")).toMatch(
      /mask-image:\s*var\(--living-photo-depth\);/,
    );
  });

  it('keeps the small texts of the door, and the sign, at their 390 px size on a narrower phone', () => {
    for (const token of [
      'text-neon-trade',
      'text-rated-on',
      'text-rating-count',
      'text-sign',
      'text-sign-vi',
      'size-sign',
    ]) {
      expect(tokens, token).toMatch(
        new RegExp(`--story-${token}: max\\([^;]*var\\(--story-text-entrance-least\\)[^;]*;`),
      );
    }
  });

  it('wraps the lead plainly, as wide as the board sets it', () => {
    expect(rulesOf(still, '.lead')).toMatch(/text-wrap:\s*wrap;/);
  });

  it('keeps its room before it renders, as a frame without ring text does', () => {
    expect(rulesOf(still, '.frame')).toMatch(/content-visibility:\s*auto/);
    expect(rulesOf(still, '.frame')).toMatch(
      /contain-intrinsic-block-size:\s*auto var\(--story-size-rating-placeholder\)/,
    );
  });
});
