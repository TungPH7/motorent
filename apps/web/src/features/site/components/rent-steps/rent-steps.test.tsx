import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { PublicBikeModel, PublicSite } from '@motorent/contracts/public-site';
import { screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { localeSettings, locales, type Locale } from '~/config/i18n';
import { LOGO_URL } from '~/lib/site/brand-assets';
import { ALL_CHANNELS, channelsOn } from '~/testing/chat-fixtures';
import { bikeModelFixture, siteFixture } from '~/testing/msw/public-api';
import { MESSAGES, renderWithIntl } from '~/testing/render';
import { RentSteps, ROAD_SIDE_PATH } from './rent-steps';
import { SAMPLE_TIMES, useRentSteps } from './use-rent-steps';

// The depth map never loads here: the photo stays as the server drew it.
vi.mock('~/lib/browser/preload-image', () => ({
  preloadImage: vi.fn(() => new Promise<never>(() => undefined)),
}));

const SPRITE = '/story-objects.svg?v=0123abcd';

type Point = [number, number];

/** The length of a path of absolute M, C and S commands, summed over many short chords. */
function pathLength(d: string): number {
  const numbers = (text: string) => (text.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
  let length = 0;
  let at: Point = [0, 0];
  let control: Point = [0, 0];
  for (const [, command = '', args = ''] of d.matchAll(/([MCS])([^MCS]*)/g)) {
    const n = numbers(args);
    if (command === 'M') {
      at = [n[0] ?? 0, n[1] ?? 0];
      control = at;
      continue;
    }
    const [c1, c2, end]: [Point, Point, Point] =
      command === 'C'
        ? [
            [n[0] ?? 0, n[1] ?? 0],
            [n[2] ?? 0, n[3] ?? 0],
            [n[4] ?? 0, n[5] ?? 0],
          ]
        : [
            [2 * at[0] - control[0], 2 * at[1] - control[1]],
            [n[0] ?? 0, n[1] ?? 0],
            [n[2] ?? 0, n[3] ?? 0],
          ];
    let previous = at;
    for (let step = 1; step <= 400; step += 1) {
      const t = step / 400;
      const along = (axis: 0 | 1) =>
        (1 - t) ** 3 * at[axis] +
        3 * (1 - t) ** 2 * t * c1[axis] +
        3 * (1 - t) * t ** 2 * c2[axis] +
        t ** 3 * end[axis];
      const point: Point = [along(0), along(1)];
      length += Math.hypot(point[0] - previous[0], point[1] - previous[1]);
      previous = point;
    }
    at = end;
    control = c2;
  }
  return length;
}
const BASE = 'https://photos.test/public/bike-models';

/** A listed model with one cover photo, with or without its depth map. */
function model(slug: string, name: string, type: PublicBikeModel['type'], depth = true) {
  return bikeModelFixture({
    slug,
    name,
    type,
    photos: [
      {
        url: `${BASE}/${slug}/p1.jpg`,
        depthUrl: depth ? `${BASE}/${slug}/p1.depth-a1.png` : null,
        width: 1600,
        height: 1067,
      },
    ],
  });
}

const EVO = model('evo', 'VinFast Evo', 'ELECTRIC');
const LEAD = model('lead', 'Honda Lead', 'SCOOTER');

/** The frame as the home story builds it: words on the server, the view on the client. */
function Frame(props: { site: PublicSite; models: readonly PublicBikeModel[]; locale: Locale }) {
  const steps = useRentSteps(props.site, props.models, props.locale);
  return <RentSteps {...steps} spriteUrl={SPRITE} />;
}

function show({
  site = {},
  models = [LEAD, EVO],
  locale = 'en',
}: {
  site?: Partial<PublicSite>;
  models?: readonly PublicBikeModel[];
  locale?: Locale;
} = {}) {
  return renderWithIntl(
    <Frame
      site={siteFixture({ chatChannels: ALL_CHANNELS, ...site })}
      models={models}
      locale={locale}
    />,
    { locale },
  );
}

/** A sample time as the page's language writes it. */
const clock = (locale: Locale, [hour, minute]: readonly [number, number]) =>
  new Intl.DateTimeFormat(localeSettings[locale].languageTag, {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'UTC',
  }).format(Date.UTC(2000, 0, 1, hour, minute));

afterEach(() => {
  vi.restoreAllMocks();
});

describe('RentSteps', () => {
  it('is a section named by its title, with the lead under it', () => {
    show();
    const section = screen.getByRole('region', { name: MESSAGES.en.story.steps.title });
    expect(within(section).getByRole('heading', { level: 2 })).toHaveTextContent(
      'From one message to the open road.',
    );
    expect(section).toHaveTextContent(MESSAGES.en.story.steps.lead);
  });

  it.each(locales)("numbers the three steps in the page's digits (%s)", (locale) => {
    // Every number format made, by its language: the steps' must be the page's.
    const NumberFormat = Intl.NumberFormat;
    const made: unknown[] = [];
    vi.spyOn(Intl, 'NumberFormat').mockImplementation(function (
      ...args: ConstructorParameters<typeof Intl.NumberFormat>
    ) {
      made.push(args[0]);
      return new NumberFormat(...args);
    });
    const { container } = show({ locale });
    const tag = localeSettings[locale].languageTag;
    expect(made).toContain(tag);
    const items = within(screen.getByRole('list')).getAllByRole('listitem');
    expect(items).toHaveLength(3);
    const steps = MESSAGES[locale].story.steps;
    expect(
      items.map((item) => within(item).getByRole('heading', { level: 3 }).textContent),
    ).toEqual([steps.one.title, steps.two.title, steps.three.title]);
    const posts = [...container.querySelectorAll('[data-post]')];
    expect(posts.map((post) => post.querySelector('[data-post-number]')?.textContent)).toEqual(
      [1, 2, 3].map((n) => new Intl.NumberFormat(tag).format(n)),
    );
    // The post's word in capitals, as the page's language writes them; the post itself is decor.
    for (const post of posts) {
      expect(post.querySelector('[data-post-label]')).toHaveTextContent(
        steps.postLabel.toLocaleUpperCase(tag),
      );
      expect(post).toHaveAttribute('aria-hidden', 'true');
      expect(post.querySelector('use')).toHaveAttribute('href', `${SPRITE}#km-post`);
    }
  });

  it('step 1 names the first chat app of the language', () => {
    show();
    expect(
      screen.getByText('Send your dates, your hotel and the bike you like on WhatsApp.'),
    ).toBeInTheDocument();
  });

  it("step 1 names the language's app when WhatsApp is off", () => {
    show({ site: { chatChannels: channelsOn('KAKAOTALK', 'MESSENGER') }, locale: 'ko' });
    const text = MESSAGES.ko.story.steps.one.text.replace('{app}', MESSAGES.ko.chat.apps.KAKAOTALK);
    expect(screen.getByText(text)).toBeInTheDocument();
  });

  it('has a sentence without an app when none is on', () => {
    show({ site: { chatChannels: [] } });
    expect(
      screen.getByText('Send us your dates, your hotel and the bike you like.'),
    ).toBeInTheDocument();
    expect(screen.queryByText(/WhatsApp/)).not.toBeInTheDocument();
  });

  it('never says the shop answers in English', () => {
    const { container } = show();
    expect(container).not.toHaveTextContent(/answer in English/i);
  });

  it('the stamp says the passport stays with you, to screen readers too', () => {
    const { container } = show();
    const stamp = screen.getByRole('img', {
      name: 'We never keep your passport. It stays with you.',
    });
    expect(stamp.querySelector('textPath')).toHaveTextContent(
      'WE NEVER KEEP YOUR PASSPORT ★ IT STAYS WITH YOU ★',
    );
    expect(
      [...stamp.querySelectorAll('[data-stamp-line]')].map((line) => line.textContent),
    ).toEqual(['YOUR', 'PASSPORT', 'STAYS WITH YOU']);
    // It lies on the contract slip, whose paper its ink is measured on (story-tokens.test.ts).
    expect(stamp.closest('[data-slip]')).toHaveTextContent('Vietnamese and English');
    // The ring runs on its own circle, and the stamp's ink filter is its own too.
    const ringId = stamp.querySelector('textPath')?.getAttribute('href')?.slice(1) ?? '';
    expect(container.querySelector(`[id="${ringId}"]`)?.tagName).toBe('path');
  });

  it('the stamp starts in its final state, before the reader sees it', () => {
    const { container } = show();
    // No IntersectionObserver in jsdom: the stamp stays down, as with reduced motion.
    expect(container.querySelector('[data-reveal]')).toHaveAttribute('data-reveal', 'still');
  });

  it('the contract says it is in Vietnamese and English, the licence checked', () => {
    show();
    expect(screen.getByText('Rental contract')).toBeInTheDocument();
    expect(screen.getByText('Vietnamese and English')).toBeInTheDocument();
    expect(screen.getByText('Driving licence checked')).toBeInTheDocument();
  });

  it('the chat is a figure labelled as an example, from the shop', () => {
    show();
    const chat = screen.getByRole('figure', { name: 'An example chat with the shop' });
    expect(chat).toHaveTextContent('Tiệm Thử');
    expect(chat).toHaveTextContent('online');
    expect(chat.querySelector('img')).toHaveAttribute('src', LOGO_URL);
    expect(chat.querySelector('img')).toHaveAttribute('alt', '');
    const bubbles = [...chat.querySelectorAll('[data-from]')];
    expect(bubbles.map((bubble) => bubble.getAttribute('data-from'))).toEqual([
      'guest',
      'shop',
      'guest',
    ]);
    // The guest's messages carry the read ticks, from the sprite.
    expect(bubbles[0]?.querySelector('use')).toHaveAttribute('href', `${SPRITE}#tick`);
    expect(bubbles[1]?.querySelector('use')).toBeNull();
  });

  it('formats the sample times in the language', () => {
    for (const locale of ['en', 'vi'] as const) {
      const view = show({ locale });
      const chat = screen.getByRole('figure');
      const [asked, answered, thanked, delivery] = [
        SAMPLE_TIMES.asked,
        SAMPLE_TIMES.answered,
        SAMPLE_TIMES.thanked,
        SAMPLE_TIMES.delivery,
      ].map((time) => clock(locale, time));
      const times = [...chat.querySelectorAll('[data-time]')].map((time) => time.textContent);
      expect(times).toEqual([asked, answered, thanked]);
      expect(chat).toHaveTextContent(delivery ?? '');
      expect(view.container.querySelector('[data-hotel-tag]')).toHaveTextContent(delivery ?? '');
      view.unmount();
    }
    expect(clock('en', SAMPLE_TIMES.asked)).not.toBe(clock('vi', SAMPLE_TIMES.asked));
  });

  it('names no bike model', () => {
    const { container } = show({ models: [EVO, LEAD] });
    for (const name of [EVO.name, LEAD.name]) expect(container.innerHTML).not.toContain(name);
  });

  it("parks the hero model's photo, cut out and still, with the hotel tag on it", () => {
    const { container } = show();
    const bike = container.querySelector<HTMLElement>('[data-bike]');
    // The electric model, as the hero chooses it; drawn as a still cut-out, no canvas.
    expect(bike?.querySelector('img')).toHaveAttribute(
      'src',
      expect.stringContaining(encodeURIComponent('/photos/bike-models/evo/p1.jpg')),
    );
    expect(bike?.querySelector('[data-cutout]')).toHaveAttribute('data-cutout', 'on');
    // The living photo's logic hands the depth map over in the property frame 4's mask reads.
    const frame = bike?.querySelector<HTMLElement>('[data-cutout]');
    expect(frame?.style.getPropertyValue('--living-photo-depth')).toBe(
      'url("/photos/bike-models/evo/p1.depth-a1.png")',
    );
    expect(readFileSync(join(import.meta.dirname, 'rent-steps.module.css'), 'utf8')).toMatch(
      /mask-image:\s*var\(--living-photo-depth\)/,
    );
    expect(container.querySelector('canvas')).toBeNull();
    expect(bike).toHaveAttribute('aria-hidden', 'true');
    // A fixed box from the photo's own size: nothing moves when it loads.
    expect(bike?.style.getPropertyValue('--steps-bike-ratio')).toBe('1600 / 1067');
    expect(bike?.querySelector('[data-hotel-tag]')).toHaveTextContent('Hotel lobby');
  });

  it('a photo without a depth map stands as a card', () => {
    const { container } = show({ models: [model('lead', 'Honda Lead', 'SCOOTER', false)] });
    expect(container.querySelector('[data-bike] [data-cutout]')).toHaveAttribute(
      'data-cutout',
      'card',
    );
  });

  it('a model without a photo leaves the spot empty', () => {
    const { container } = show({ models: [bikeModelFixture({ photos: [] })] });
    expect(container.querySelector('[data-bike]')).toBeNull();
    expect(container.querySelector('[data-hotel-tag]')).toBeNull();
    // The rest of the frame stays.
    expect(screen.getByRole('img', { name: /passport/ })).toBeInTheDocument();
  });

  it("hangs the key on a tag with the shop's name and the city", () => {
    const { container } = show();
    const key = container.querySelector('[data-key]');
    expect(key).toHaveAttribute('aria-hidden', 'true');
    expect(key?.querySelector('use')).toHaveAttribute('href', `${SPRITE}#key`);
    expect(key?.querySelector('[data-key-name]')).toHaveTextContent('TIỆM THỬ');
    expect(key?.querySelector('[data-key-place]')).toHaveTextContent('Da Nang');
  });

  it('without a shop name, the chat and the key use the generic name', () => {
    const { container } = show({ site: { shortName: '', shopName: '' } });
    expect(screen.getByRole('figure')).toHaveTextContent(MESSAGES.en.site.fallbackName);
    expect(container.querySelector('[data-key-name]')).toHaveTextContent(
      MESSAGES.en.site.fallbackName.toLocaleUpperCase('en'),
    );
  });
});

describe('the rent steps styles', () => {
  const css = readFileSync(join(import.meta.dirname, 'rent-steps.module.css'), 'utf8').replace(
    /\/\*[\s\S]*?\*\//g,
    '',
  );
  const VIEW_GATE = '@supports (animation-timeline: view())';
  const MOTION = '@media (prefers-reduced-motion: no-preference)';
  const WIDE = /@media \(min-width: (\d+(?:\.\d+)?)rem\)/;

  /** Where the block that opens at `start` closes (the index of its closing brace). */
  function closeOf(text: string, start: number): number {
    const open = text.indexOf('{', start);
    let depth = 0;
    for (let at = open; at < text.length; at += 1) {
      if (text[at] === '{') depth += 1;
      if (text[at] === '}') depth -= 1;
      if (depth === 0) return at;
    }
    return text.length;
  }
  /** The text inside the braces of the block that opens at `start`. */
  const blockAt = (text: string, start: number) =>
    text.slice(text.indexOf('{', start) + 1, closeOf(text, start));
  /** Every block opened by `header`, as written: its header, its braces and what they hold. */
  function blocks(text: string, header: string): string[] {
    const found: string[] = [];
    for (let at = text.indexOf(header); at >= 0; at = text.indexOf(header, closeOf(text, at))) {
      found.push(text.slice(at, closeOf(text, at) + 1));
    }
    return found;
  }
  /** `text` without the blocks opened by `header`. */
  const without = (text: string, header: string) =>
    blocks(text, header).reduce((rest, block) => rest.replace(block, ''), text);
  /** The declarations of the rules whose selector list includes `selector`, in `text`. */
  function rulesFor(text: string, selector: string): string {
    return [...text.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
      .filter(([, selectors = '']) =>
        selectors.split(',').some((one) => one.trim().split(/[\s>+~]/)[0] === selector),
      )
      .map(([, , body = '']) => body)
      .join('\n');
  }

  const keyframes = blocks(css, '@keyframes');
  const motion = [...blocks(css, VIEW_GATE), ...blocks(css, MOTION)];
  /** The sheet without its motion blocks and keyframes: what every reader gets. */
  const still = without(without(without(css, '@keyframes'), VIEW_GATE), MOTION);
  /** The phone's sheet: the still one without its wider layouts. */
  const phone = without(still, '@media');

  it('the stamp, posts and road start hidden only when armed or inside the motion queries', () => {
    expect(motion.length).toBeGreaterThan(0);
    // Outside the motion queries nothing is hidden, tied to the scroll or animated.
    expect(still).not.toMatch(/opacity:\s*0\b|stroke-dashoffset|animation|offset-distance/);
    expect(still).not.toMatch(/data-reveal/);
    // The stamp hides only once armed (useFirstView), and only where motion is allowed.
    const reveal = blocks(css, MOTION).join('\n');
    expect(reveal).toMatch(/\[data-reveal='armed'\] \.stamp\s*\{[^}]*opacity:\s*0;/);
    expect(reveal).toMatch(/\[data-reveal='seen'\] \.stamp\s*\{[^}]*animation:/);
    // The posts and the road move with the scroll, inside both gates.
    const scrolled = blocks(css, VIEW_GATE)
      .flatMap((gate) => blocks(gate, MOTION))
      .join('\n');
    for (const selector of [
      '.post',
      '.roadLayer',
      '.roadDashes',
      '.roadSideLayer',
      '.roadSideDashes',
      '.scooter',
      '.bubble',
    ]) {
      expect(rulesFor(scrolled, selector), selector).toMatch(/animation-timeline:/);
    }
    // The scooter shows only there: hidden by default.
    expect(rulesFor(still, '.scooter')).toMatch(/display:\s*none/);
    expect(rulesFor(scrolled, '.scooter')).toMatch(/display:\s*inline/);
  });

  it('animates transform, opacity, clip-path, stroke-dashoffset and the ride only', () => {
    expect(keyframes.length).toBeGreaterThan(0);
    const properties = new Set(
      keyframes.flatMap((block) =>
        [...blockAt(block, 0).matchAll(/([\w-]+)\s*:[^;{}]*;/g)].map(([, name]) => name),
      ),
    );
    expect(
      [...properties].filter(
        (name) =>
          !['transform', 'opacity', 'clip-path', 'stroke-dashoffset', 'offset-distance'].includes(
            name ?? '',
          ),
      ),
    ).toEqual([]);
  });

  it('the road runs down the side below 48rem', () => {
    // Phone first: the side road, the wide one hidden.
    expect(rulesFor(phone, '.roadWide')).toMatch(/display:\s*none/);
    expect(rulesFor(phone, '.roadSide')).toMatch(/display:\s*block/);
    expect(rulesFor(phone, '.roadSide')).not.toMatch(/display:\s*none/);
    // The road crosses the page only from a width of at least 48rem.
    const wide = [...css.matchAll(new RegExp(WIDE, 'g'))];
    const crossing = wide.filter((match) =>
      /display:\s*block/.test(rulesFor(blockAt(css, match.index), '.roadWide')),
    );
    expect(crossing).toHaveLength(1);
    expect(Number(crossing[0]?.[1])).toBeGreaterThanOrEqual(48);
    expect(rulesFor(blockAt(css, crossing[0]?.index ?? 0), '.roadSide')).toMatch(/display:\s*none/);
  });

  it("draws the phone's road as long as its path, a pixel of road for a pixel of scroll", () => {
    const tokens = readFileSync(
      join(import.meta.dirname, '../home-story/story-tokens.module.css'),
      'utf8',
    );
    const length = Number(/--story-size-steps-road-length:\s*(\d+);/.exec(tokens)?.[1]);
    expect(tokens).toMatch(new RegExp(`--story-distance-steps-road-run:\\s*${length}px;`));
    expect(Math.abs(pathLength(ROAD_SIDE_PATH) - length)).toBeLessThan(2);
  });

  it('keeps its room before it renders, as every frame does', () => {
    expect(rulesFor(css, '.frame')).toMatch(/content-visibility:\s*auto/);
    expect(rulesFor(css, '.frame')).toMatch(
      /contain-intrinsic-block-size:\s*auto var\(--story-size-steps-placeholder\)/,
    );
  });
});
