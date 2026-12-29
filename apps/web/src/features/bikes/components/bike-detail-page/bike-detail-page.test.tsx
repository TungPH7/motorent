import type { ModelAvailability } from '@motorent/contracts/availability';
import type { PublicArticle } from '@motorent/contracts/public-articles';
import type { PublicBikeModel, PublicSite } from '@motorent/contracts/public-site';
import { fireEvent, screen, within } from '@testing-library/react';
import type { ReactElement } from 'react';
import { renderToString } from 'react-dom/server';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Locale } from '~/config/i18n';
import { ROUTES } from '~/config/routes';
import type { MaskBox } from '~/lib/photos/mask-box';
import { channelsOn } from '~/testing/chat-fixtures';
import {
  articleFixture,
  bikeModelFixture,
  bikeUnitFixture,
  modelPhotoFixture,
  siteFixture,
} from '~/testing/msw/public-api';
import { MESSAGES, renderWithIntl } from '~/testing/render';
import { BikeDetailPage } from './bike-detail-page';

vi.mock('~/i18n/navigation', async () =>
  (await import('~/testing/navigation-mock')).navigationMock(),
);
// The query as Next gives it to the client: what the address says.
vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(window.location.search),
}));

/** Puts the page at an address, as a visit does. */
const visit = (address: string) => window.history.replaceState(null, '', address);
afterEach(() => visit('/'));

type Unit = PublicBikeModel['units'][number];
type Photo = PublicBikeModel['photos'][number];

const NOW = new Date('2026-12-29T06:00:00Z');
const FREE: ModelAvailability = { status: 'AVAILABLE_TODAY', availableFrom: null };
const FIXING: ModelAvailability = { status: 'MAINTENANCE', availableFrom: null };
const OVERDUE: ModelAvailability = { status: 'BACK_ON', availableFrom: null };
const back = (availableFrom: string): ModelAvailability => ({ status: 'BACK_ON', availableFrom });

const BASE = 'https://photos.test/public/bike-models/evo';
const photoOf = (name: string, color: Photo['color']): Photo => ({
  ...modelPhotoFixture(`${BASE}/${name}.jpg`),
  depthUrl: `${BASE}/${name}.depth-a1.png`,
  color,
});
const PHOTOS = [
  photoOf('red', 'RED'),
  photoOf('green', 'GREEN'),
  photoOf('black', 'BLACK'),
  photoOf('white', 'WHITE'),
];
const BOX: MaskBox = { width: 943, height: 912, left: 70, top: 40, boxWidth: 783, boxHeight: 812 };
const BOXES = Object.fromEntries(
  ['red', 'green', 'black', 'white'].map((name) => [`/photos/bike-models/evo/${name}.jpg`, BOX]),
);

/** Made-up plates, in the order given. */
const bikes = (...units: Partial<Unit>[]): Unit[] =>
  units.map((unit, index) =>
    bikeUnitFixture({ plate: `43T1-000.${String(index + 1).padStart(2, '0')}`, ...unit }),
  );
const RED: Partial<Unit> = { color: 'RED', modelYear: 2025 };
const GREEN: Partial<Unit> = { color: 'GREEN', modelYear: 2025 };
const BLACK: Partial<Unit> = { color: 'BLACK', modelYear: 2023 };
const WHITE: Partial<Unit> = { color: 'WHITE', modelYear: 2024, availability: back('2027-01-03') };
const FOUR = bikes(RED, GREEN, BLACK, WHITE);
/** Eight bikes; the last three are folded away on a phone: one free, one rented, one in repair. */
const EIGHT = bikes(
  RED,
  { ...RED, modelYear: 2023 },
  GREEN,
  { color: 'BLUE', modelYear: 2024 },
  BLACK,
  { color: 'CREAM', modelYear: 2022 },
  WHITE,
  { color: 'ORANGE', modelYear: 2022, availability: FIXING },
);

const evoOf = (units: Unit[], overrides: Partial<PublicBikeModel> = {}) =>
  bikeModelFixture({
    slug: 'evo',
    name: 'VinFast Evo',
    type: 'ELECTRIC',
    photos: PHOTOS,
    units,
    ...overrides,
  });

const DESCRIPTION = articleFixture({
  kind: 'MODEL',
  description: 'A light scooter for the coast road.',
  body: {
    type: 'doc',
    content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Easy to ride all day.' }] }],
  },
});

interface PageOptions {
  bike?: string | null;
  site?: Partial<PublicSite>;
  locale?: Locale;
  description?: PublicArticle | null;
  boxes?: Record<string, MaskBox | null>;
  /** The shop's models; the page's alone when not given. */
  models?: PublicBikeModel[];
}

function pageOf(
  model: PublicBikeModel,
  {
    bike = null,
    site = {},
    locale = 'en',
    description = null,
    boxes = BOXES,
    models = [model],
  }: PageOptions = {},
): ReactElement {
  return (
    <BikeDetailPage
      model={model}
      models={models}
      locale={locale}
      site={siteFixture({ chatChannels: channelsOn('WHATSAPP'), ...site })}
      now={NOW}
      boxes={boxes}
      bike={bike}
      description={description}
      descriptionBody={description && <p>Easy to ride all day.</p>}
    />
  );
}

const show = (model: PublicBikeModel, options: PageOptions = {}) =>
  renderWithIntl(pageOf(model, options), { locale: options.locale ?? 'en' });
const detail = (
  overrides: Parameters<typeof bikeModelFixture>[0] = {},
  description: PublicArticle | null = null,
) => show(bikeModelFixture(overrides), { description });

const stage = () => screen.getByRole('region', { name: 'VinFast Evo' });
const radio = (name: string | RegExp) => screen.getByRole('radio', { name });
const pictures = () => within(stage()).queryAllByRole('img', { name: /^VinFast Evo/ });
const ask = () => screen.getByRole('link', { name: /^Ask / });
/** The ready message of a chat link. */
const messageOf = (link: HTMLElement) =>
  new URL(link.getAttribute('href') ?? '').searchParams.get('text');
const line = () => stage().querySelector('[data-line]');

describe('the top of a model’s page', () => {
  it('starts with the first free bike, named by the picture, the line, the button and the message', () => {
    show(evoOf(FOUR));
    expect(screen.getByRole('heading', { level: 1, name: 'VinFast Evo' })).toBeInTheDocument();
    const group = screen.getByRole('group', { name: 'Pick your Evo' });
    expect(within(group).getAllByRole('radio')).toHaveLength(4);
    expect(within(group).getByText('3 of 4 free today')).toBeInTheDocument();
    expect(radio('Red, 2025, 43T1-000.01, free today')).toBeChecked();
    expect(line()).toHaveTextContent('Red, 2025. Free today');
    const [picture, ...others] = pictures();
    expect(others).toEqual([]);
    expect(picture).toHaveAccessibleName('VinFast Evo, Red');
    expect(picture).toHaveAttribute('src', expect.stringContaining('red.jpg'));
    expect(ask()).toHaveAccessibleName('Ask for the red Evo');
    expect(messageOf(ask())).toBe(
      "Hello! I'd like to rent the red VinFast Evo, 2025, plate 43T1-000.01.",
    );
    expect(ask()).toHaveAccessibleDescription('Opens WhatsApp with this bike in the message.');
    expect(within(stage()).getByText('150.000 ₫')).toBeInTheDocument();
  });

  it('loads its photo at once and first in line: it is the LCP', () => {
    show(evoOf(FOUR));
    const [picture] = pictures();
    expect(picture).toHaveAttribute('loading', 'eager');
    expect(picture).toHaveAttribute('fetchpriority', 'high');
  });

  it('changes everything to the bike picked, and says the change of the picture once', async () => {
    const { user } = show(evoOf(FOUR));
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    await user.click(radio(/^Green/));
    expect(line()).toHaveTextContent('Green, 2025. Free today');
    const [picture, ...others] = pictures();
    expect(others).toEqual([]);
    expect(picture).toHaveAccessibleName('VinFast Evo, Green');
    expect(picture).toHaveAttribute('src', expect.stringContaining('green.jpg'));
    expect(ask()).toHaveAccessibleName('Ask for the green Evo');
    expect(messageOf(ask())).toContain('green VinFast Evo, 2025, plate 43T1-000.02');
    expect(screen.getAllByRole('status')).toHaveLength(1);
    expect(screen.getByRole('status')).toHaveTextContent('Now in the picture: VinFast Evo, Green');
  });

  it('says each bike of the card once: the row’s radio does, what the row draws does not', () => {
    show(evoOf(FOUR));
    const row = radio(/^White/).closest('label');
    if (!row) throw new Error('no row');
    const [input, ...drawn] = row.children;
    expect(input).toHaveAccessibleName('White, 2024, 43T1-000.04, rented out, back on 3 January');
    expect(drawn.length).toBeGreaterThan(0);
    for (const part of drawn) expect(part).toHaveAttribute('aria-hidden', 'true');
  });

  it('goes from bike to bike with the arrow keys', async () => {
    const { user } = show(evoOf(FOUR));
    await user.tab();
    expect(radio(/^Red/)).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(radio(/^Green/)).toBeChecked();
    expect(ask()).toHaveAccessibleName('Ask for the green Evo');
  });

  it('fades for a rented bike, under a calendar with the day it is back', async () => {
    const { user } = show(evoOf(FOUR));
    expect(stage()).not.toHaveAttribute('data-gone');
    await user.click(radio(/^White/));
    expect(stage()).toHaveAttribute('data-gone', 'true');
    expect(screen.getByRole('img', { name: 'Back on 3 January' })).toBeInTheDocument();
    expect(ask()).toHaveAccessibleName('Ask about the white Evo from 3 January');
    expect(messageOf(ask())).toContain('from 3 January');
    await user.click(radio(/^Red/));
    expect(stage()).not.toHaveAttribute('data-gone');
    expect(screen.queryByRole('img', { name: 'Back on 3 January' })).not.toBeInTheDocument();
  });

  it('hangs today’s date for a bike back today, and the workshop’s sign for one in repair', async () => {
    const { user } = show(
      evoOf(
        bikes({ ...RED, availability: back('2026-12-29') }, { ...GREEN, availability: FIXING }),
      ),
    );
    expect(stage()).toHaveAttribute('data-gone', 'true');
    expect(screen.getByRole('img', { name: 'Back on 29 December' })).toBeInTheDocument();
    expect(line()).toHaveTextContent('Red, 2025. Back today');
    await user.click(radio(/^Green/));
    expect(screen.getByRole('img', { name: 'In maintenance' })).toBeInTheDocument();
    expect(ask()).toHaveAccessibleName('Ask about the green Evo');
  });

  it('hangs no calendar anywhere for an overdue bike', () => {
    const { container } = show(evoOf(bikes({ ...RED, availability: OVERDUE })));
    expect(stage()).toHaveAttribute('data-gone', 'true');
    expect(line()).toHaveTextContent('Red, 2025. Rented out');
    expect(screen.queryByRole('img', { name: /back/i })).not.toBeInTheDocument();
    expect(container.querySelector('[data-mark]')).toBeNull();
    expect(messageOf(screen.getByRole('link', { name: 'Ask about the Evo' }))).toContain(
      'When can I rent',
    );
  });

  it('shows a model’s only bike as one large paint, with nothing to choose', () => {
    show(evoOf(bikes(RED)));
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
    expect(screen.queryByText('Pick your Evo')).not.toBeInTheDocument();
    const sample = stage().querySelector<HTMLElement>('[data-only-bike]');
    if (!sample) throw new Error('no paint of the only bike');
    expect(sample).toHaveTextContent('Red, 2025');
    expect(sample).toHaveTextContent('Free today');
    expect(within(sample).getByText('43T1-000.01')).toBeInTheDocument();
    expect(ask()).toHaveAccessibleName('Ask for the Evo');
  });

  describe('a colour with no photo', () => {
    const BLUE = bikes(RED, { color: 'BLUE', modelYear: 2024 });

    it('is drawn as an outline in its paint, never in another colour’s photo', async () => {
      const { user } = show(evoOf(BLUE));
      await user.click(radio(/^Blue/));
      expect(
        screen.getByRole('img', { name: 'The shape of a VinFast Evo in blue paint' }),
      ).toBeInTheDocument();
      expect(within(stage()).getByText('No photo yet')).toBeInTheDocument();
      expect(pictures()).toEqual([]);
      expect(screen.getByRole('status')).toHaveTextContent('There is no photo of this bike yet.');
      expect(ask()).toHaveAccessibleName('Ask for the blue Evo');
      await user.click(radio(/^Red/));
      expect(within(stage()).queryByText('No photo yet')).not.toBeInTheDocument();
      expect(pictures()).toHaveLength(1);
    });

    it('leaves the giant word alone when no photo has a depth map', () => {
      const { container } = show(evoOf(BLUE, { photos: [] }), { boxes: {} });
      expect(within(stage()).queryAllByRole('img')).toEqual([]);
      expect(within(stage()).queryByText('No photo yet')).not.toBeInTheDocument();
      expect(container.querySelector('svg text')).toHaveTextContent('EVO');
    });
  });

  it('names no colour for a photo that serves every colour', () => {
    show(evoOf(bikes(RED, GREEN), { photos: [photoOf('red', null)] }));
    expect(pictures()[0]).toHaveAccessibleName('VinFast Evo');
  });

  it('leaves the choice to the address, not to what a browser brings back on a reload', () => {
    show(evoOf(FOUR));
    for (const each of screen.getAllByRole('radio')) {
      expect(each).toHaveAttribute('autocomplete', 'off');
    }
  });

  describe('opened at one bike', () => {
    it('has it picked from the first paint', () => {
      const html = renderToString(
        <NextIntlClientProvider locale="en" messages={MESSAGES.en}>
          {pageOf(evoOf(FOUR), { bike: '43T1-000.03' })}
        </NextIntlClientProvider>,
      );
      expect(html).toContain('Black, 2023. Free today');
      expect(html).toContain('black.jpg');
      expect(html).not.toContain('red.jpg');
      expect(html).toContain('Ask for the black Evo');
    });

    it('ignores a plate that is none of its bikes', () => {
      show(evoOf(FOUR), { bike: '43T1-999.99' });
      expect(radio(/^Red/)).toBeChecked();
    });

    it('goes by the address when the page comes back with the answer for another bike', () => {
      visit('/en/bikes/evo?bike=43T1-000.02');
      show(evoOf(FOUR), { bike: '43T1-000.03' });
      expect(radio(/^Green/)).toBeChecked();
      expect(ask()).toHaveAccessibleName('Ask for the green Evo');
    });
  });

  describe('the address', () => {
    const address = () => window.location.pathname + window.location.search + window.location.hash;

    it('names the bike picked, keeps its other parts and adds nothing to the history', async () => {
      visit('/en/bikes/evo?gclid=abc#prices');
      const { user } = show(evoOf(FOUR));
      const entries = window.history.length;
      expect(address()).toBe('/en/bikes/evo?gclid=abc#prices');
      await user.click(radio(/^Green/));
      expect(address()).toBe('/en/bikes/evo?gclid=abc&bike=43T1-000.02#prices');
      await user.click(radio(/^Red/));
      expect(address()).toBe('/en/bikes/evo?gclid=abc&bike=43T1-000.01#prices');
      expect(window.history.length).toBe(entries);
    });

    it('is written as the bikes page links to the bike', async () => {
      visit('/bikes/evo');
      const { user } = show(evoOf(FOUR));
      await user.click(radio(/^Green/));
      expect(address()).toBe(ROUTES.bikeUnit('evo', '43T1-000.02'));
    });

    it('stays as it is until a guest picks, a plate that is none of the bikes included', () => {
      visit('/en/bikes/evo?bike=43T1-999.99');
      const replace = vi.spyOn(window.history, 'replaceState');
      show(evoOf(FOUR), { bike: '43T1-999.99' });
      expect(replace).not.toHaveBeenCalled();
      replace.mockRestore();
    });
  });

  describe('six bikes and more', () => {
    const rest = () => stage().querySelectorAll('[data-rest]');
    const folded = () => stage().querySelector('fieldset')?.hasAttribute('data-folded');

    it('folds those after the fifth away on a phone, behind a button that opens them in place', async () => {
      const { user } = show(evoOf(EIGHT));
      // CSS hides them on a phone only: they are all in the page.
      expect(screen.getAllByRole('radio')).toHaveLength(8);
      expect(rest()).toHaveLength(3);
      expect(folded()).toBe(true);
      const more = screen.getByRole('button', { name: /Show 3 more/ });
      expect(more).toHaveTextContent('1 free today');
      expect(more).toHaveAttribute('aria-expanded', 'false');
      await user.click(more);
      expect(folded()).toBe(false);
      expect(screen.queryByRole('button', { name: /more$/ })).not.toBeInTheDocument();
      expect(radio(/^Cream/)).toHaveFocus();
      expect(radio(/^Cream/)).not.toBeChecked();
    });

    it('starts open when the bike it is opened at would be hidden', () => {
      show(evoOf(EIGHT), { bike: '43T1-000.07' });
      expect(radio(/^White/)).toBeChecked();
      expect(folded()).toBe(false);
      expect(screen.queryByRole('button', { name: /Show/ })).not.toBeInTheDocument();
    });

    it('starts open when only a bike there has a photo', () => {
      show(evoOf(EIGHT, { photos: [photoOf('white', 'CREAM')] }));
      expect(radio(/^Cream/)).toBeChecked();
      expect(folded()).toBe(false);
    });

    it('says so when none of the rest is free', () => {
      show(evoOf(bikes(RED, GREEN, BLACK, RED, GREEN, WHITE)));
      expect(screen.getByRole('button', { name: /Show 1 more/ })).toHaveTextContent(
        'None free today',
      );
    });
  });

  describe('the button', () => {
    it('opens the first app of the page’s language, and does not promise what it cannot carry', () => {
      const chatChannels = channelsOn('KAKAOTALK', 'ZALO');
      show(evoOf(FOUR), { site: { chatChannels } });
      expect(ask()).toHaveAttribute('href', expect.stringContaining('zalo.me'));
      expect(ask()).toHaveAccessibleDescription('Opens Zalo. Tell us which bike you want.');
    });

    it('opens the QR sheet for WeChat', async () => {
      const { user } = show(evoOf(FOUR), { site: { chatChannels: channelsOn('WECHAT') } });
      await user.click(screen.getByRole('button', { name: 'Ask for the red Evo' }));
      expect(screen.getByText('WeChat ID: tiemthu_dn')).toBeVisible();
    });

    it('calls the shop when no app is on', () => {
      show(evoOf(FOUR), { site: { chatChannels: [] } });
      expect(ask()).toHaveAttribute('href', 'tel:+84905000111');
      expect(ask()).toHaveAccessibleDescription('Calls the shop.');
      expect(ask()).not.toHaveAttribute('target');
    });

    it('is not there without an app and a phone', () => {
      show(evoOf(FOUR), { site: { chatChannels: [], phone: '' } });
      expect(screen.queryByText(/^Ask /)).not.toBeInTheDocument();
      expect(screen.getAllByRole('radio')).toHaveLength(4);
    });
  });

  describe('without the list of bikes (an older answer of the api)', () => {
    it('shows the model as before, and asks for it with no colour or plate', () => {
      show(evoOf([]));
      expect(screen.queryByRole('radio')).not.toBeInTheDocument();
      expect(stage().querySelector('[data-only-bike]')).toBeNull();
      expect(line()).toHaveTextContent('Available today');
      expect(pictures()[0]).toHaveAccessibleName('VinFast Evo');
      expect(ask()).toHaveAccessibleName('Ask for the Evo');
      expect(messageOf(ask())).toBe("Hello! I'd like to rent the VinFast Evo.");
    });

    it('asks for the day a rented model is back', () => {
      show(evoOf([], { availability: back('2027-01-03') }));
      expect(ask()).toHaveAccessibleName('Ask about the Evo from 3 January');
    });
  });

  it('keeps a choice made before the page’s script came', () => {
    const ui = pageOf(evoOf(FOUR));
    const container = document.createElement('div');
    container.innerHTML = renderToString(
      <NextIntlClientProvider locale="en" messages={MESSAGES.en}>
        {ui}
      </NextIntlClientProvider>,
    );
    document.body.append(container);
    const green = container.querySelector<HTMLInputElement>('input[value="43T1-000.02"]');
    if (!green) throw new Error('no radio for the green bike');
    green.checked = true;
    renderWithIntl(ui, { container, hydrate: true });
    expect(ask()).toHaveAccessibleName('Ask for the green Evo');
    expect(window.location.search).toBe('?bike=43T1-000.02');
    container.remove();
  });

  it('fetches a photo when its row is pointed at, unseen until it is picked', () => {
    show(evoOf(FOUR));
    const row = radio(/^Green/).closest('label');
    if (!row) throw new Error('no row');
    fireEvent.pointerEnter(row);
    const laid = [...stage().querySelectorAll('img')].map((image) => image.getAttribute('src'));
    expect(laid).toHaveLength(2);
    expect(laid[1]).toContain('green.jpg');
    expect(stage().querySelectorAll('[data-shown]')).toHaveLength(1);
  });

  it.each(['vi', 'en', 'ko', 'zh', 'ja', 'fr'] as const)(
    'has every word in %s, with no gap for a bike without a year',
    (locale) => {
      show(evoOf(bikes({ ...RED, modelYear: null }, GREEN)), { locale });
      expect(document.body).not.toHaveTextContent(/null|undefined|bikes\.|\{|, ,|, \./);
    },
  );
});

describe('BikeDetailPage', () => {
  it.each([
    [FREE, 'Available today'],
    [FIXING, 'In maintenance'],
    [back('2026-12-30'), 'Rented out, back on Wednesday 30 December'],
    [back('2026-12-29'), 'Rented out, back today'],
    [OVERDUE, 'Rented out'],
  ])("says today's status in words: %o", (availability, words) => {
    detail({ availability });
    expect(document.querySelector('[data-line]')).toHaveTextContent(words);
  });

  const headings = () =>
    screen.getAllByRole('heading').map((heading) => [heading.tagName, heading.textContent]);

  it('goes from the poster to the prices, the ride, the description and the other bikes', () => {
    show(evoOf(FOUR), {
      description: DESCRIPTION,
      models: [evoOf(FOUR), bikeModelFixture()],
    });
    expect(headings()).toEqual([
      ['H1', 'VinFast Evo'],
      ['H2', 'Pick your Evo'],
      ['H2', 'Keep it longer, pay less a day.'],
      ['H2', 'Twist and go.'],
      ['H2', 'About this bike'],
    ]);
    const others = screen.getByRole('region', { name: 'Other bikes' });
    const about = screen.getByRole('region', { name: 'About this bike' });
    expect(about.compareDocumentPosition(others)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it('gives the poster the colour the model has on the bikes page', () => {
    show(evoOf(FOUR), { models: [bikeModelFixture(), evoOf(FOUR)] });
    expect(stage()).toHaveAttribute('data-palette', 'teal');
  });

  it('shows no other bikes when the shop has one model', () => {
    show(evoOf(FOUR));
    expect(screen.queryByRole('region', { name: 'Other bikes' })).not.toBeInTheDocument();
  });

  it('shows the CMS description when there is one', () => {
    detail({}, DESCRIPTION);
    const about = screen.getByRole('region', { name: 'About this bike' });
    expect(within(about).getByText('A light scooter for the coast road.')).toBeInTheDocument();
    expect(within(about).getByText('Easy to ride all day.')).toBeInTheDocument();
  });

  it('has no part about the bike without one', () => {
    detail();
    expect(screen.queryByRole('heading', { name: 'About this bike' })).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Photos' })).not.toBeInTheDocument();
  });

  describe('the model’s other photos', () => {
    const more = [photoOf('red-2', 'RED'), photoOf('seat', null), photoOf('blue', 'BLUE')];
    const all = [...PHOTOS, ...more];
    const names = (region: HTMLElement) =>
      within(region)
        .getAllByRole('img')
        .map((image) => [
          image.getAttribute('alt'),
          /[\w-]+(?=\.jpg)/.exec(decodeURIComponent(image.getAttribute('src') ?? ''))?.[0],
        ]);

    it('stand with the description, without a colour the shop does not have', () => {
      show(evoOf(FOUR, { photos: all }), { description: DESCRIPTION });
      expect(names(screen.getByRole('region', { name: 'About this bike' }))).toEqual([
        ['VinFast Evo, photo 1 of 2', 'red-2'],
        ['VinFast Evo, photo 2 of 2', 'seat'],
      ]);
    });

    it('have a heading of their own without one', () => {
      show(evoOf(FOUR, { photos: all }));
      expect(names(screen.getByRole('region', { name: 'Photos' }))).toHaveLength(2);
    });

    it('are all but the cover while the api lists no bikes', () => {
      show(evoOf([], { photos: [photoOf('red', null), photoOf('seat', null)] }));
      expect(names(screen.getByRole('region', { name: 'Photos' }))).toEqual([
        ['VinFast Evo, photo 1 of 1', 'seat'],
      ]);
    });
  });

  it.each(['vi', 'en', 'ko', 'zh', 'ja', 'fr'] as const)('has every word in %s', (locale) => {
    show(evoOf(FOUR), {
      locale,
      description: DESCRIPTION,
      models: [evoOf(FOUR), bikeModelFixture({ availability: FIXING })],
    });
    expect(document.body).not.toHaveTextContent(/null|undefined|bikes\.|\{|<|NaN/);
  });
});
