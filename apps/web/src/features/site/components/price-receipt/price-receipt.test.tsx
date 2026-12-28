import { join } from 'node:path';
import { lateFee, MINUTES_PER_HOUR } from '@motorent/contracts/pricing';
import type { PublicBikeModel, PublicSite } from '@motorent/contracts/public-site';
import { screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { locales, type Locale } from '~/config/i18n';
import { blockAt, blocks, readCss, rulesOf, without } from '~/testing/css-blocks';
import { bikeModelFixture, siteFixture } from '~/testing/msw/public-api';
import { MESSAGES, renderWithIntl } from '~/testing/render';
import { PriceReceipt } from './price-receipt';
import { LATE_FREE_HOURS, PRICE_RECEIPT_LIMIT, usePriceReceipt } from './use-price-receipt';

vi.mock('~/i18n/navigation', async () =>
  (await import('~/testing/navigation-mock')).navigationMock('/'),
);

const SPRITE = '/story-objects.svg?v=0123abcd';
const POINT = { lat: 16.0544, lng: 108.2022 };
const CIRCLE =
  'Delivery is free within 2 km by road; the red circle shows roughly how far that is.';

interface FrameProps {
  site: PublicSite;
  models: readonly PublicBikeModel[];
  locale: Locale;
}

/** The frame as the home story builds it: words on the server, the view on the client. */
function Frame({ site, models, locale }: FrameProps) {
  const prices = usePriceReceipt(site, models, locale);
  return prices && <PriceReceipt {...prices} spriteUrl={SPRITE} />;
}

function show({
  site = siteFixture(),
  models = [bikeModelFixture()],
  locale = 'en',
}: Partial<FrameProps> = {}) {
  return renderWithIntl(<Frame site={site} models={models} locale={locale} />, { locale });
}

/** The receipt's lines under a term: the texts of every <dd> of its group. */
const linesOf = (term: string) =>
  within(screen.getByText(term, { selector: 'dt' }).parentElement ?? document.body)
    .getAllByRole('definition')
    .map((line) => line.textContent.replace(/\s+/g, ' '));
const terms = () => screen.getAllByRole('term').map((term) => term.textContent);

describe('PriceReceipt', () => {
  it("lists each model's day, 7-day and 30-day prices in the language's money format", () => {
    const models = [
      bikeModelFixture(),
      bikeModelFixture({
        slug: 'sirius',
        name: 'Yamaha Sirius',
        dayVnd: 120_000,
        weekVnd: 700_000,
        monthVnd: 2_000_000,
      }),
    ];
    const { unmount } = show({ models });
    const section = screen.getByRole('region', { name: MESSAGES.en.story.prices.title });
    expect(within(section).getByRole('heading', { level: 2 })).toHaveTextContent(
      'Pay by the day. We bring it to you.',
    );
    expect(linesOf('Honda Lead')).toEqual([
      '₫150,000 / day',
      '7 days₫900,000',
      '30 days₫2,500,000',
    ]);
    expect(linesOf('Yamaha Sirius')).toEqual([
      '₫120,000 / day',
      '7 days₫700,000',
      '30 days₫2,000,000',
    ]);
    expect(section).toHaveTextContent('TIỆM THỬ');
    expect(section).toHaveTextContent('DA NANG · PRICE LIST');
    expect(section).toHaveTextContent('PRICES IN VIETNAMESE DONG');
    expect(section).toHaveTextContent('CẢM ƠN · THANK YOU');
    expect(screen.getByRole('link', { name: 'All prices and delivery' })).toHaveAttribute(
      'href',
      '/prices',
    );
    unmount();

    show({ models, locale: 'vi' });
    expect(linesOf('Honda Lead')).toEqual([
      '150.000 ₫ / ngày',
      '7 ngày900.000 ₫',
      '30 ngày2.500.000 ₫',
    ]);
  });

  it('skips a plan the shop does not offer', () => {
    show({
      models: [
        bikeModelFixture({ weekVnd: 0 }),
        bikeModelFixture({ slug: 'evo', name: 'VinFast Evo', monthVnd: 0 }),
        // Not rented by the day: not on a list of day prices.
        bikeModelFixture({ slug: 'vespa', name: 'Vespa', dayVnd: 0 }),
      ],
    });
    expect(linesOf('Honda Lead')).toEqual(['₫150,000 / day', '30 days₫2,500,000']);
    expect(linesOf('VinFast Evo')).toEqual(['₫150,000 / day', '7 days₫900,000']);
    expect(terms()).not.toContain('Vespa');
  });

  it('at most six models', () => {
    const names = Array.from({ length: 8 }, (_, index) => `Bike ${index + 1}`);
    show({ models: names.map((name) => bikeModelFixture({ slug: name, name })) });
    expect(PRICE_RECEIPT_LIMIT).toBe(6);
    expect(terms().filter((term) => term.startsWith('Bike '))).toEqual(
      names.slice(0, PRICE_RECEIPT_LIMIT),
    );
  });

  it('null without a day price', () => {
    expect(show({ models: [bikeModelFixture({ dayVnd: 0 })] }).container).toBeEmptyDOMElement();
    expect(show({ models: [] }).container).toBeEmptyDOMElement();
  });

  describe('the delivery rows', () => {
    const delivery = (freeDistanceMeters: number, feePerKmVnd: number) =>
      show({
        site: siteFixture({ mapPoint: POINT, delivery: { freeDistanceMeters, feePerKmVnd } }),
      });
    /** The terms after the model's: the delivery's and the late return's. */
    const fees = () => terms().slice(1, -1);

    it('free within 2 km then 15 000 a km', () => {
      delivery(2_000, 15_000);
      expect(fees()).toEqual(['Delivery within 2 km', 'Each km farther']);
      expect(linesOf('Delivery within 2 km')).toEqual(['FREE']);
      expect(linesOf('Each km farther')).toEqual(['₫15,000']);
      // The map tells the same rule.
      const range = screen.getByRole('figure').querySelector('circle[data-role="range"]');
      expect(range).toBeInTheDocument();
      expect(screen.getByRole('figure')).toHaveTextContent(/The circle marks 2 km around the shop/);
      expect(screen.getByText(CIRCLE)).toBeInTheDocument();
      expect(screen.getByText('Free within 2 km by road')).toBeInTheDocument();
      expect(screen.getByText('Farther away: ₫15,000 for each extra km')).toBeInTheDocument();
    });

    it('always free: one row, and no circle that would say otherwise', () => {
      delivery(2_000, 0);
      expect(fees()).toEqual(['Delivery to your hotel']);
      expect(linesOf('Delivery to your hotel')).toEqual(['FREE']);
      expect(screen.queryByRole('figure')).not.toBeInTheDocument();
      expect(screen.queryByText(CIRCLE)).not.toBeInTheDocument();
    });

    it('paid from the first km: one row with the price', () => {
      delivery(0, 15_000);
      expect(fees()).toEqual(['Delivery, per km']);
      expect(linesOf('Delivery, per km')).toEqual(['₫15,000']);
      expect(screen.queryByRole('figure')).not.toBeInTheDocument();
      expect(screen.queryByText(CIRCLE)).not.toBeInTheDocument();
    });

    it('none while the rule is unknown', () => {
      delivery(0, 0);
      expect(fees()).toEqual([]);
    });
  });

  it('says how far delivery is free by road, never that the whole circle is', () => {
    // The circle is as the crow flies and the fee follows the road, so a hotel inside it may pay.
    for (const locale of locales) {
      const { leadCircle, note } = MESSAGES[locale].story.prices;
      expect(leadCircle, locale).toContain('{freeKm, number}');
      expect(note, locale).toContain('{freeKm, number}');
    }
  });

  it('no map and no red-circle sentence without a map point', () => {
    const { container } = show({ site: siteFixture({ mapPoint: null }) });
    expect(screen.queryByRole('figure')).not.toBeInTheDocument();
    expect(container).not.toHaveTextContent(/circle/i);
    expect(screen.getByText('Same price for every rider, in Vietnamese dong.')).toBeInTheDocument();
    // The prices, the delivery and the link stay.
    expect(linesOf('Delivery within 2 km')).toEqual(['FREE']);
    expect(screen.getByRole('link', { name: 'All prices and delivery' })).toBeInTheDocument();
  });

  it('the late row says under an hour is free', () => {
    show();
    expect(linesOf('Back less than 1 h late')).toEqual(['FREE']);
    // As the bill is worked out: nothing a minute before, a fee from then on.
    const { hourVnd, dayVnd, weekVnd, monthVnd } = bikeModelFixture();
    const plan = { hourVnd, dayVnd, weekVnd, monthVnd };
    const freeMinutes = LATE_FREE_HOURS * MINUTES_PER_HOUR;
    expect(lateFee(plan, 1, freeMinutes - 1)).toBe(0);
    expect(lateFee(plan, 1, freeMinutes)).toBeGreaterThan(0);
  });

  it("names the site's fallback when the shop has no name", () => {
    show({ site: siteFixture({ shopName: '', shortName: '' }) });
    expect(
      screen.getByText(MESSAGES.en.site.fallbackName.toUpperCase(), { selector: 'p' }),
    ).toBeInTheDocument();
  });

  it('draws the barcode and the arrow from the sprite, for the eye only', () => {
    const { container } = show({ site: siteFixture({ mapPoint: POINT }) });
    for (const id of ['barcode', 'marker-arrow', 'arrow']) {
      const use = container.querySelector(`use[href="${SPRITE}#${id}"]`);
      expect(use, id).toBeInTheDocument();
      expect(use?.closest('[aria-hidden="true"]'), id).not.toBeNull();
    }
  });

  it('numbers the lines in the order they print', () => {
    const { container } = show({ site: siteFixture({ mapPoint: POINT }) });
    const receipt = container.querySelector<HTMLElement>('[data-receipt]');
    const lines = [...(receipt?.querySelectorAll<HTMLElement>('[style*="--line:"]') ?? [])].map(
      (line) => Number(line.style.getPropertyValue('--line')),
    );
    // A model's name and its day price share a line, as every label and its price do.
    const total = Number(receipt?.style.getPropertyValue('--lines'));
    expect([...lines].sort((a, b) => a - b)).toEqual(lines);
    expect([...new Set(lines)]).toEqual(Array.from({ length: total }, (_, index) => index));
    // Shop, heading, 3 prices, 3 rows of delivery and late return, currency, barcode, thanks.
    expect(total).toBe(11);
  });
});

describe('the price receipt styles', () => {
  const css = readCss(join(import.meta.dirname, 'price-receipt.module.css'));
  const VIEW_GATE = '@supports (animation-timeline: view())';
  const MOTION = '@media (prefers-reduced-motion: no-preference)';
  const keyframes = blocks(css, '@keyframes');
  /** The sheet without its motion blocks and keyframes: what every reader gets. */
  const still = without(without(without(css, '@keyframes'), VIEW_GATE), MOTION);
  const scrolled = blocks(css, VIEW_GATE)
    .flatMap((gate) => blocks(gate, MOTION))
    .join('\n');
  /** What moves on its own, once: the motion query outside the scroll-driven one. */
  const timed = blocks(without(css, VIEW_GATE), MOTION).join('\n');
  const played = (rules: string) => {
    const name = /animation:\s*([\w-]+)/.exec(rules)?.[1] ?? '';
    return keyframes.find((block) => block.startsWith(`@keyframes ${name} `)) ?? '';
  };

  it('long model names wrap before the price', () => {
    // The name's column gives way down to a letter; the price's never does.
    expect(rulesOf(still, '.entry')).toMatch(
      /grid-template-columns:\s*minmax\(min-content, max-content\) minmax\(max-content, 1fr\);/,
    );
    expect(rulesOf(still, '.term')).toMatch(/overflow-wrap:\s*anywhere;/);
    expect(rulesOf(still, '.price')).toMatch(/white-space:\s*nowrap;/);
  });

  it("the receipt's printing sits inside the motion queries", () => {
    expect(still).not.toMatch(/animation|view-timeline|transition|clip-path|opacity:\s*0\b/);
    expect(rulesOf(scrolled, '.receipt')).toMatch(/view-timeline:/);
    expect(played(rulesOf(scrolled, '.receipt'))).toMatch(/clip-path:/);
    // Printed to the end once the receipt is wholly in view.
    expect(rulesOf(scrolled, '.receipt')).toMatch(/animation-range:[^;]*entry-crossing 100%;/);
    // One line after another: each starts further on by its number.
    const line = rulesOf(scrolled, '.line');
    expect(played(line)).toMatch(/opacity:\s*0;/);
    expect(line).toMatch(/--printed:[^;]*var\(--line\) \/ var\(--lines\)/);
    expect(line).toMatch(/animation-range:\s*entry-crossing var\(--printed\)/);
    // Only what the compositor or the painter moves without a layout.
    const moved = new Set(
      keyframes.flatMap((block) =>
        [...blockAt(block, 0).matchAll(/([\w-]+)\s*:[^;{}]*;/g)].map(([, name]) => name),
      ),
    );
    expect([...moved].sort()).toEqual(['clip-path', 'opacity', 'stroke-dashoffset']);
  });

  it('the marker draws only once the tiles are ready', () => {
    const ready = rulesOf(timed, ".paper:has([data-tiles='ready']) [data-role='range']");
    expect(ready).toMatch(/animation:[^;]*var\(--story-duration-marker\)/);
    expect(ready).toMatch(/stroke-dasharray:\s*1;/);
    expect(played(ready)).toMatch(/from\s*\{\s*stroke-dashoffset:\s*1;/);
    // Until then, and for a reader who asks for less motion, the circle is drawn in full.
    const drawn = rulesOf(still, ".paper [data-role='range']");
    expect(drawn).toMatch(/stroke:\s*var\(--story-color-marker\)/);
    expect(css.match(/stroke-dasharray/g)).toHaveLength(1);
  });

  it('keeps its room before it renders, as a frame without ring text does', () => {
    expect(rulesOf(css, '.frame')).toMatch(/content-visibility:\s*auto/);
    expect(rulesOf(css, '.frame')).toMatch(
      /contain-intrinsic-block-size:\s*auto var\(--story-size-prices-placeholder\)/,
    );
  });
});
