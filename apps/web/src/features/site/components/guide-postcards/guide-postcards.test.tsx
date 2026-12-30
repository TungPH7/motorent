import { join } from 'node:path';
import type { PublicArticleEntry } from '@motorent/contracts/public-articles';
import { screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Locale } from '~/config/i18n';
import { blockAt, blocks, readCss, rulesOf, without } from '~/testing/css-blocks';
import { articleEntryFixture } from '~/testing/msw/public-api';
import { MESSAGES, renderWithIntl } from '~/testing/render';
import { GuidePostcards } from './guide-postcards';
import { GUIDE_POSTCARD_LIMIT, useGuidePostcards } from './use-guide-postcards';
import { COVER_BOXES, FRONT_DRIFT_SCALE } from './use-guide-postcards-view';

vi.mock('~/i18n/navigation', async () =>
  (await import('~/testing/navigation-mock')).navigationMock('/'),
);

const SPRITE = '/story-objects.svg?v=0123abcd';
/** The test env's public bucket (vitest.config.mts). */
const BUCKET = 'https://photos.test/public';

/** A guide of the page's language, published on a day of December 2026 (10:00 in Da Nang). */
function guide(slug: string, day: number, overrides: Partial<PublicArticleEntry> = {}) {
  return articleEntryFixture({
    id: `guide-${slug}`,
    slug,
    title: `Guide ${slug}`,
    description: `About ${slug}.`,
    topic: 'ROAD_TRIPS',
    publishedAt: new Date(Date.UTC(2026, 11, day, 3)).toISOString(),
    cover: { url: `${BUCKET}/articles/guide-${slug}/p1.jpg`, width: 1600, height: 1067 },
    ...overrides,
  });
}

/** The frame as the home story builds it: words on the server, the view on the client. */
function Frame({ entries, locale }: { entries: readonly PublicArticleEntry[]; locale: Locale }) {
  const guides = useGuidePostcards(entries, locale);
  return guides && <GuidePostcards {...guides} spriteUrl={SPRITE} />;
}

function show(entries: readonly PublicArticleEntry[], locale: Locale = 'en') {
  return renderWithIntl(<Frame entries={entries} locale={locale} />, { locale });
}

const cards = () => within(screen.getByRole('list')).getAllByRole('listitem');

describe('GuidePostcards', () => {
  it('shows the three newest guides of the language, newest first', () => {
    show([
      guide('oldest', 12),
      guide('newest', 20),
      guide('in-vietnamese', 22, { locale: 'vi' }),
      guide('older', 15),
      guide('newer', 18),
    ]);
    const section = screen.getByRole('region', { name: MESSAGES.en.story.guides.title });
    expect(within(section).getByRole('heading', { level: 2 })).toHaveTextContent(
      'Where to ride this week.',
    );
    expect(GUIDE_POSTCARD_LIMIT).toBe(3);
    expect(cards()).toHaveLength(GUIDE_POSTCARD_LIMIT);
    expect(
      cards().map((card) => within(card).getByRole('heading', { level: 3 }).textContent),
    ).toEqual(['Guide newest', 'Guide newer', 'Guide older']);
    expect(cards()[0]).toHaveTextContent('About newest.');
    // Every guide of the language is one link away.
    expect(screen.getByRole('link', { name: 'All travel guides' })).toHaveAttribute(
      'href',
      '/guides',
    );
  });

  it('shows road trips only: a newer guide of another topic, or of none, is not about where to ride', () => {
    const { unmount } = show([
      guide('law', 22, { topic: 'LICENCE_LAW', cover: null }),
      guide('loose', 21, { topic: null }),
      guide('road', 20),
    ]);
    expect(cards()).toHaveLength(1);
    expect(cards()[0]).toHaveTextContent('Guide road');
    unmount();
    show([guide('law', 22, { topic: 'LICENCE_LAW' })]);
    expect(screen.queryByRole('region')).not.toBeInTheDocument();
  });

  it('shows fewer postcards when the language has fewer guides', () => {
    show([guide('only', 20), guide('in-vietnamese', 22, { locale: 'vi' })]);
    expect(cards()).toHaveLength(1);
  });

  it('null without a guide in the language', () => {
    const { container } = show([guide('in-vietnamese', 22, { locale: 'vi' })]);
    expect(container).toBeEmptyDOMElement();
  });

  it('a guide with a cover shows it on the front and in the stamp, lazily, for the eye only', () => {
    show([guide('son-tra', 20)]);
    const [card] = cards();
    expect(card).toHaveAttribute('data-cover', 'photo');
    const front = card?.querySelector('[data-front] img');
    const stamp = card?.querySelector('[data-stamp]');
    for (const image of [front, stamp?.querySelector('img')]) {
      expect(image).toHaveAttribute(
        'src',
        expect.stringContaining(encodeURIComponent('/photos/articles/guide-son-tra/p1.jpg')),
      );
      expect(image).toHaveAttribute('alt', '');
      expect(image).toHaveAttribute('loading', 'lazy');
      expect(image).toHaveAttribute('sizes', expect.stringMatching(/\(min-width: 64rem\)/));
    }
    // The stamp is the sprite's, the cover laid in its window.
    expect(stamp?.querySelector('use')).toHaveAttribute('href', `${SPRITE}#postage-stamp`);
    expect(stamp?.closest('[aria-hidden="true"]')).not.toBeNull();
  });

  it('fetches each cover at the width it shows: a 3:2 photo cropped to its box', () => {
    show([guide('large', 20), guide('small', 18)]);
    const [large, small] = cards();
    const sizes = (card: HTMLElement | undefined, image: string) =>
      card?.querySelector(`[data-${image}] img`)?.getAttribute('sizes');
    // A portrait box shows a landscape cover by its height: wider than the box. The fronts drift
    // at 108 %, and a wide card may grow taller with its words.
    expect(sizes(large, 'front')).toBe('(min-width: 64rem) 45rem, 19rem');
    expect(sizes(large, 'stamp')).toBe('(min-width: 64rem) 8rem, 6rem');
    expect(sizes(small, 'front')).toBe('(min-width: 64rem) 24rem, 19rem');
    expect(sizes(small, 'stamp')).toBe('(min-width: 64rem) 6rem, 6rem');
  });

  it('a guide without a cover is a text postcard with no image', () => {
    show([
      guide('no-cover', 20, { cover: null }),
      // A cover from elsewhere than the public bucket: the site may not serve it.
      guide('elsewhere', 18, {
        cover: { url: 'https://elsewhere.test/articles/x/p1.jpg', width: null, height: null },
      }),
    ]);
    for (const card of cards()) {
      expect(card).toHaveAttribute('data-cover', 'none');
      expect(card.querySelector('img')).toBeNull();
      expect(card.querySelector('[data-front]')).toBeNull();
      // The stamp stays, the sprite's plain one.
      expect(card.querySelector('[data-stamp] use')).toHaveAttribute(
        'href',
        `${SPRITE}#postage-stamp`,
      );
    }
  });

  it('the title is the link and the cue is hidden from screen readers', () => {
    show([guide('son-tra', 20, { title: 'The Son Tra loop' })]);
    const [card] = cards();
    if (!card) throw new Error('no card');
    // One link per postcard, named by the guide's title, inside its heading.
    const [link, ...others] = within(card).getAllByRole('link');
    expect(others).toEqual([]);
    expect(link).toHaveAccessibleName('The Son Tra loop');
    expect(link).toHaveAttribute('href', '/guides/son-tra');
    expect(link?.parentElement?.tagName).toBe('H3');
    const cue = card.querySelector('[data-cue]');
    expect(cue).toHaveTextContent('Read the guide');
    expect(cue).toHaveAttribute('aria-hidden', 'true');
    expect(cue?.closest('a')).toBeNull();
    // The objects on the card are decoration.
    for (const object of card.querySelectorAll('[data-tape], [data-stamp], [data-postmark]')) {
      expect(object.closest('[aria-hidden="true"]')).not.toBeNull();
    }
  });

  it("the postmark date is written in the language, in the shop's time zone", () => {
    // 01:30 on 20 December in Da Nang, still the 19th in UTC.
    const publishedAt = '2026-12-19T18:30:00.000Z';
    // The day before the month, in English too: a postmark is read that way round.
    const dates = { en: '20 DEC', vi: '20 THG 12', ja: '12月20日', fr: '20 DÉC.' } as const;
    for (const locale of ['en', 'vi', 'ja', 'fr'] as const) {
      const view = show([guide('son-tra', 20, { locale, publishedAt })], locale);
      const postmark = view.container.querySelector('[data-postmark]');
      expect(postmark?.querySelector('use')).toHaveAttribute('href', `${SPRITE}#postmark`);
      expect(postmark?.querySelector('[data-postmark-date]')).toHaveTextContent(dates[locale]);
      view.unmount();
    }
  });

  it("the postmark names the city in the language's capitals", () => {
    for (const [locale, place] of [
      ['en', 'DA NANG'],
      ['vi', 'ĐÀ NẴNG'],
    ] as const) {
      const view = show([guide('son-tra', 20, { locale })], locale);
      const ring = view.container.querySelector('[data-postmark] textPath');
      expect(ring).toHaveTextContent(place);
      // The words run on the postmark's own arc.
      const arc = ring?.getAttribute('href')?.slice(1) ?? '';
      expect(view.container.querySelector(`[id="${arc}"]`)?.tagName).toBe('path');
      view.unmount();
    }
  });
});

describe('the guide postcards styles', () => {
  const css = readCss(join(import.meta.dirname, 'guide-postcards.module.css'));
  const tokens = readCss(join(import.meta.dirname, '../home-story/story-tokens.module.css'));
  const VIEW_GATE = '@supports (animation-timeline: view())';
  const MOTION = '@media (prefers-reduced-motion: no-preference)';
  const WIDE = '@media (min-width: 64rem)';
  const HOVER = '@media (hover: hover)';

  /** The value a story token has, by day. */
  const token = (name: string) =>
    new RegExp(`--${name}:\\s*([^;]+);`).exec(tokens)?.[1]?.trim() ?? '';
  const keyframes = blocks(css, '@keyframes');
  /** The sheet without its motion blocks and keyframes: what every reader gets. */
  const still = without(without(without(css, '@keyframes'), VIEW_GATE), MOTION);
  /** The phone's sheet: the still one without its wider layouts. */
  const phone = without(still, '@media');
  const wide = blocks(css, WIDE)
    .map((block) => blockAt(block, 0))
    .join('\n');

  it('the description is clamped', () => {
    // On a phone: three lines, cut with an ellipsis.
    const description = rulesOf(phone, '.description');
    expect(description).toMatch(/display:\s*-webkit-box;/);
    expect(description).toMatch(/-webkit-box-orient:\s*vertical;/);
    expect(description).toMatch(/overflow:\s*hidden;/);
    expect(description).toMatch(/-webkit-line-clamp:\s*var\(--story-lines-postcard\);/);
    expect(token('story-lines-postcard')).toBe('3');
    // On the wide board: two on the small cards, none on the large one.
    expect(rulesOf(wide, '.description')).toMatch(
      /-webkit-line-clamp:\s*var\(--story-lines-postcard-small\);/,
    );
    expect(token('story-lines-postcard-small')).toBe('2');
    expect(rulesOf(wide, '.card:first-child .description')).toMatch(/-webkit-line-clamp:\s*none;/);
  });

  it('the image reveal sits inside the motion queries', () => {
    // Outside them nothing is hidden, clipped, tied to the scroll or moving.
    expect(still).not.toMatch(/animation|view-timeline|transition|opacity:\s*0\b/);
    expect(rulesOf(still, '.front')).not.toMatch(/clip-path/);
    const scrolled = blocks(css, VIEW_GATE)
      .flatMap((gate) => blocks(gate, MOTION))
      .join('\n');
    // The front opens with the scroll, and its photo drifts inside it.
    expect(rulesOf(scrolled, '.front')).toMatch(/animation-timeline:/);
    expect(rulesOf(scrolled, '.frontPhoto')).toMatch(/animation-timeline:/);
    const opens = /animation:\s*([\w-]+)/.exec(rulesOf(scrolled, '.front'))?.[1] ?? '';
    expect(keyframes.find((block) => block.startsWith(`@keyframes ${opens} `))).toMatch(
      /clip-path:/,
    );
    // Only transform, opacity and clip-path move.
    const properties = new Set(
      keyframes.flatMap((block) =>
        [...blockAt(block, 0).matchAll(/([\w-]+)\s*:[^;{}]*;/g)].map(([, name]) => name),
      ),
    );
    expect(
      [...properties].filter((name) => !['transform', 'opacity', 'clip-path'].includes(name ?? '')),
    ).toEqual([]);
  });

  it('hover lifts and straightens a card, only where the pointer can hover', () => {
    const hover = blocks(css, HOVER).join('\n');
    expect(hover).toMatch(/\.card:hover\s*\{[^}]*rotate:\s*var\(--story-angle-postcard-flat\)/);
    expect(token('story-angle-postcard-flat')).toBe('0deg');
    // The change takes --duration-fade, only for a reader who allows motion.
    const moving = blocks(css, MOTION)
      .flatMap((block) => blocks(block, HOVER))
      .join('\n');
    expect(rulesOf(moving, '.card')).toMatch(/transition:[^;]*var\(--duration-fade\)/);
  });

  it('breaks a card title where its line is full, as the board does', () => {
    // base.css balances every heading; a postcard's title fills its first line.
    expect(rulesOf(phone, '.cardTitle')).toMatch(/text-wrap:\s*wrap;/);
  });

  it('on a phone the cards scroll sideways, one card per stop', () => {
    const list = rulesOf(phone, '.cards');
    expect(list).toMatch(/overflow-x:\s*auto;/);
    expect(list).toMatch(/scroll-snap-type:\s*x mandatory;/);
    expect(list).toMatch(/scrollbar-width:\s*none;/);
    expect(rulesOf(phone, '.card')).toMatch(/scroll-snap-align:\s*start;/);
    expect(rulesOf(phone, '.card')).toMatch(/scroll-snap-stop:\s*always;/);
    // The wide board lays them out instead.
    expect(rulesOf(wide, '.cards')).toMatch(/overflow:\s*visible;/);
  });

  it('sizes the covers from the boxes the stylesheet gives them', () => {
    /** A wide board's size, in its pixels (calc(n * the board's unit)). */
    const board = (name: string) =>
      Number(
        new RegExp(`--${name}:\\s*calc\\(([\\d.]+) \\* var\\(--story-size-guides-unit\\)\\)`).exec(
          tokens,
        )?.[1],
      );
    /** A phone's size in CSS pixels, from the first rem in its value. */
    const px = (name: string) => Number(/([\d.]+)rem/.exec(token(name))?.[1]) * 16;
    for (const wide of ['large', 'small'] as const) {
      expect(COVER_BOXES[wide].front).toEqual({
        width: board(`story-size-postcard-front-${wide}-wide`),
        height:
          board(`story-size-postcard-${wide}-block-wide`) -
          2 * board(`story-space-postcard-${wide}-wide`),
      });
    }
    expect(COVER_BOXES.phone.front).toEqual({
      width: px('story-size-postcard') - 2 * px('story-space-postcard'),
      height: px('story-size-postcard-front'),
    });
    // The stamp's window: inset from its edges (top and bottom, then the sides) in its 78 / 94.
    const [insetBlock = 0, insetInline = 0] = token('story-place-stamp-window')
      .split(' ')
      .map((inset) => parseFloat(inset) / 100);
    const [ratioWidth = 0, ratioHeight = 0] = token('story-ratio-postage-stamp')
      .split('/')
      .map(Number);
    const stamps = {
      phone: px('story-size-postage-stamp'),
      large: board('story-size-postage-stamp-large-wide'),
      small: board('story-size-postage-stamp-small-wide'),
    };
    for (const [place, stamp] of Object.entries(stamps) as [keyof typeof stamps, number][]) {
      expect(COVER_BOXES[place].stamp.width).toBeCloseTo(stamp * (1 - 2 * insetInline), 0);
      expect(COVER_BOXES[place].stamp.height).toBeCloseTo(
        ((stamp * ratioHeight) / ratioWidth) * (1 - 2 * insetBlock),
        0,
      );
    }
    expect(token('story-scale-front-drift')).toBe(String(FRONT_DRIFT_SCALE));
  });
});
