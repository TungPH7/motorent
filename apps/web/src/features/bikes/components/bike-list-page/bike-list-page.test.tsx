import type { PublicBikeModel } from '@motorent/contracts/public-site';
import { render, screen, within } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextIntlClientProvider } from 'next-intl';
import type { Locale } from '~/config/i18n';
import { bikeModelFixture, bikeUnitFixture, siteFixture } from '~/testing/msw/public-api';
import { MESSAGES, renderWithIntl } from '~/testing/render';
import { BikeListPage, type BikeListPageProps } from './bike-list-page';

vi.mock('~/i18n/navigation', async () =>
  (await import('~/testing/navigation-mock')).navigationMock(),
);

const NOW = new Date('2026-12-13T06:00:00Z');
const BUCKET = 'https://photos.test/public';
const RATES = {
  base: 'VND' as const,
  perVnd: { USD: 0.00004, EUR: 0.000036, KRW: 0.05, JPY: 0.006, CNY: 0.00026 },
  fetchedAt: NOW.toISOString(),
};
const PHOTO = {
  url: `${BUCKET}/bike-models/evo/p1.jpg`,
  depthUrl: `${BUCKET}/bike-models/evo/p1.depth.png`,
  width: 984,
  height: 900,
  color: null,
};
/** The path the site serves PHOTO at. */
const PHOTO_SRC = '/photos/bike-models/evo/p1.jpg';
const BOX = { width: 984, height: 900, left: 56, top: 27, boxWidth: 781, boxHeight: 810 };

const evo = bikeModelFixture({
  slug: 'vinfast-evo',
  name: 'VinFast Evo',
  type: 'ELECTRIC',
  engineCc: null,
  motorWatts: 1_500,
  topSpeedKmh: 70,
  storageLiters: 12,
  photos: [PHOTO],
});
const rentedLead = bikeModelFixture({
  availability: { status: 'BACK_ON', availableFrom: '2027-01-03' },
});
const leadBackToday = bikeModelFixture({
  availability: { status: 'BACK_ON', availableFrom: '2026-12-13' },
});
const overdueLead = bikeModelFixture({
  availability: { status: 'BACK_ON', availableFrom: null },
});
const brokenSirius = bikeModelFixture({
  slug: 'yamaha-sirius',
  name: 'Yamaha Sirius',
  availability: { status: 'MAINTENANCE', availableFrom: null },
});

function renderPage(
  models: PublicBikeModel[],
  { locale = 'en', ...props }: Partial<BikeListPageProps> & { locale?: Locale } = {},
) {
  return renderWithIntl(
    <BikeListPage
      models={models}
      locale={locale}
      site={siteFixture({ rates: RATES })}
      now={NOW}
      boxes={{ [PHOTO_SRC]: BOX }}
      {...props}
    />,
    { locale },
  );
}

const poster = (name: string) => {
  const found = screen
    .getAllByRole('article')
    .find((article) => within(article).queryByRole('heading', { level: 2, name }));
  if (!found) throw new Error(`no poster of ${name}`);
  return found;
};

beforeEach(() => {
  vi.stubEnv('S3_PUBLIC_BASE_URL', BUCKET);
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('BikeListPage', () => {
  it('gives every bike a poster, those free today first', () => {
    renderPage([rentedLead, evo, brokenSirius]);
    expect(screen.getByRole('heading', { level: 1, name: 'Our bikes' })).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
      'VinFast Evo',
      'Honda Lead',
      'Yamaha Sirius',
    ]);
  });

  it('says the status, the price, the facts and the way to the bike', () => {
    renderPage([evo]);
    const article = poster('VinFast Evo');
    expect(article).toHaveTextContent('Available today');
    expect(article.textContent.replaceAll('\u00a0', ' ')).toContain(
      '150.000 ₫ a day, ≈ US$6. 900.000 ₫ a week.',
    );
    expect(
      within(article)
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual(['Twist and go', 'Electric, 1,500 W', 'Up to 70 km/h', '12 L under the seat']);
    expect(within(article).getByRole('link', { name: 'See the Evo' })).toHaveAttribute(
      'href',
      '/bikes/vinfast-evo',
    );
    expect(article).not.toHaveAttribute('data-gone');
  });

  it('hangs a calendar with the day a rented bike is back, and still links to the bike', () => {
    renderPage([evo, rentedLead]);
    const article = poster('Honda Lead');
    expect(article).toHaveAttribute('data-gone', 'true');
    expect(article).toHaveTextContent('Rented out');
    const calendar = within(article).getByRole('img', { name: 'Back on 3 January' });
    expect([...calendar.querySelectorAll('text')].map((text) => text.textContent)).toEqual([
      'Back on',
      '3',
      'January',
    ]);
    expect(within(article).getByRole('link', { name: 'See the Lead' })).toBeInTheDocument();
  });

  it('says a bike due back later today is back today, under a calendar of today', () => {
    renderPage([evo, leadBackToday]);
    const article = poster('Honda Lead');
    expect(article).toHaveAttribute('data-gone', 'true');
    expect(within(article).getByText('Back today')).toBeInTheDocument();
    expect(within(article).getByRole('img', { name: 'Back on 13 December' })).toBeInTheDocument();
  });

  it('hangs today’s leaf by "Back today" when the answer is from before midnight', () => {
    renderPage([evo, leadBackToday], { now: new Date('2026-12-13T17:00:20Z') });
    const article = poster('Honda Lead');
    expect(within(article).getByText('Back today')).toBeInTheDocument();
    expect(within(article).getByRole('img', { name: 'Back on 14 December' })).toBeInTheDocument();
  });

  it('fades the poster of an overdue bike, with no calendar and no workshop sign', () => {
    renderPage([evo, overdueLead]);
    const article = poster('Honda Lead');
    expect(article).toHaveAttribute('data-gone', 'true');
    expect(within(article).getByText('Rented out')).toBeInTheDocument();
    expect(within(article).queryByRole('img')).toBeNull();
    expect(article).not.toHaveTextContent(/Back|maintenance/);
  });

  it('prints the heading in the ink of the first poster, faded or not', () => {
    const board = () => screen.getByRole('heading', { level: 1 }).parentElement;
    const { unmount } = renderPage([overdueLead]);
    expect(board()).toHaveAttribute('data-gone', 'true');
    unmount();
    renderPage([evo, overdueLead]);
    expect(board()).not.toHaveAttribute('data-gone');
  });

  it('hangs the workshop sign on a bike in maintenance, with no date', () => {
    renderPage([evo, brokenSirius]);
    const article = poster('Yamaha Sirius');
    expect(within(article).getByRole('img', { name: 'In maintenance' })).toBeInTheDocument();
    expect(article.textContent).not.toMatch(/Back on/);
  });

  it('opens a narrow poster with its button and moves the focus to its link', async () => {
    const { user } = renderPage([evo, rentedLead]);
    expect(poster('VinFast Evo')).toHaveAttribute('data-open', 'true');
    await user.click(screen.getByRole('button', { name: 'Show the Honda Lead' }));
    expect(poster('Honda Lead')).toHaveAttribute('data-open', 'true');
    expect(poster('VinFast Evo')).not.toHaveAttribute('data-open');
    expect(screen.getByRole('link', { name: 'See the Lead' })).toHaveFocus();
  });

  it('does not take the focus before a guest opens a poster', () => {
    renderPage([evo]);
    expect(document.body).toHaveFocus();
  });

  it('cuts the bike out with its map in the first HTML, and lays its photo by the bike', () => {
    renderPage([evo]);
    const bike = poster('VinFast Evo').querySelector<HTMLElement>('[data-cutout]');
    const style = bike?.getAttribute('style') ?? '';
    expect(style).toContain(encodeURIComponent('/photos/bike-models/evo/p1.depth.png'));
    expect(style).toContain('--poster-bike-ratio: 0.9642');
    expect(style).toContain('--poster-photo-width: 125.99%');
    expect(style).toContain('--poster-photo-left: -7.17%');
  });

  it('fetches the first photo at once and first, the others when they come near', () => {
    renderPage([evo, { ...rentedLead, photos: [PHOTO] }]);
    const first = poster('VinFast Evo').querySelector('img');
    const second = poster('Honda Lead').querySelector('img');
    expect(first).toHaveAttribute('loading', 'eager');
    expect(first).toHaveAttribute('fetchpriority', 'high');
    expect(second).toHaveAttribute('loading', 'lazy');
    expect(second).not.toHaveAttribute('fetchpriority');
  });

  it('shows the photo whole when the server could not read its map', () => {
    renderPage([evo], { boxes: { [PHOTO_SRC]: null } });
    const article = poster('VinFast Evo');
    expect(article.querySelector('img')).not.toBeNull();
    expect(article.querySelector('[data-cutout]')).toBeNull();
    expect(article.innerHTML).not.toContain('--poster-mask');
  });

  it('writes the page in the language of the guest', () => {
    renderPage([rentedLead], { locale: 'fr' });
    const article = poster('Honda Lead');
    expect(article).toHaveTextContent('Louée');
    expect(
      within(article).getByRole('img', { name: 'De retour le 3 janvier' }),
    ).toBeInTheDocument();
    expect(within(article).getByRole('link', { name: 'Voir la Lead' })).toBeInTheDocument();
  });

  it('without a bike says so on a poster, with a way to write to the shop', () => {
    const site = siteFixture({ chatChannels: [{ app: 'WHATSAPP', handle: '84905000111' }] });
    renderPage([], { site });
    expect(screen.getByText(/No bikes to show right now/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Message us' })).toHaveAttribute(
      'href',
      expect.stringContaining('wa.me/84905000111'),
    );
  });

  it('without a bike or a chat app shows the words alone', () => {
    renderPage([]);
    expect(screen.getByText(/No bikes to show right now/)).toBeInTheDocument();
    expect(screen.queryByRole('link')).toBeNull();
  });
});

const back = (availableFrom: string | null) => ({ status: 'BACK_ON', availableFrom }) as const;
const FIXING = { status: 'MAINTENANCE', availableFrom: null } as const;
type Unit = PublicBikeModel['units'][number];
type Color = Unit['color'];

/** The site's path of the made-up photo of one colour. */
const srcOf = (color: Color) => `/photos/bike-models/evo/${color}.jpg`;
const photoOf = (color: Color) => ({
  ...PHOTO,
  url: `${BUCKET}/bike-models/evo/${color}.jpg`,
  color,
});
/** Bikes with made-up plates, 43T1-000.01 and up, in this order. */
const bikes = (...units: Partial<Unit>[]): Unit[] =>
  units.map((unit, index) =>
    bikeUnitFixture({ plate: `43T1-000.${String(index + 1).padStart(2, '0')}`, ...unit }),
  );

const RED: Partial<Unit> = { color: 'RED', modelYear: 2025 };
const GREEN: Partial<Unit> = { color: 'GREEN', modelYear: 2025 };
const BLACK: Partial<Unit> = { color: 'BLACK', modelYear: 2023 };
const WHITE: Partial<Unit> = { color: 'WHITE', modelYear: 2024, availability: back('2027-01-03') };
const PHOTOS = (['RED', 'GREEN', 'BLACK', 'WHITE'] as const).map(photoOf);

const evoOf = (units: Unit[], photos = PHOTOS): PublicBikeModel => ({ ...evo, photos, units });
const fourEvos = evoOf(bikes(RED, GREEN, BLACK, WHITE));
const leadOut = bikeModelFixture({
  availability: back('2026-12-31'),
  photos: PHOTOS,
  units: bikes(
    { ...RED, availability: back('2026-12-31') },
    { ...GREEN, availability: back('2027-01-02') },
    { ...WHITE, availability: back(null) },
    { ...BLACK, availability: FIXING },
  ),
});

const chips = (article: HTMLElement) => within(article).getAllByRole<HTMLInputElement>('radio');
const chip = (article: HTMLElement, name: string | RegExp) =>
  within(article).getByRole<HTMLInputElement>('radio', { name });
const pathsOf = (images: NodeListOf<HTMLImageElement>) =>
  [...images].map(({ src }) => new URL(src, 'https://site.test').searchParams.get('url'));
/** The photos laid in a poster, by path. */
const laid = (article: HTMLElement) => pathsOf(article.querySelectorAll('img'));
/** The one of them on show. */
const onShow = (article: HTMLElement) => pathsOf(article.querySelectorAll('[data-shown] img'));

describe('the paint chips of a poster', () => {
  it('are one radio for each bike, in one group named after the model', () => {
    renderPage([fourEvos, leadOut]);
    const article = poster('VinFast Evo');
    const group = within(article).getByRole('group', { name: 'The VinFast Evo bikes in our shop' });
    for (const [index, name] of [
      'Red, 2025, 43T1-000.01, free today',
      'Green, 2025, 43T1-000.02, free today',
      'Black, 2023, 43T1-000.03, free today',
      'White, 2024, 43T1-000.04, rented out, back on 3 January',
    ].entries()) {
      expect(chips(group)[index]).toHaveAccessibleName(name);
    }
    expect(group.closest('a, button')).toBeNull();
    const names = [article, poster('Honda Lead')].map((each) => [
      ...new Set(chips(each).map(({ name }) => name)),
    ]);
    expect(names.map(({ length }) => length)).toEqual([1, 1]);
    expect(names[0]).not.toEqual(names[1]);
  });

  it('start with the first free bike that has a photo, and count the free ones', () => {
    renderPage([evoOf(bikes(RED, GREEN, BLACK, WHITE), PHOTOS.slice(1))]);
    const article = poster('VinFast Evo');
    expect(chip(article, /^Green/)).toBeChecked();
    expect(onShow(article)).toEqual([srcOf('GREEN')]);
    expect(laid(article)).toEqual([srcOf('GREEN')]);
    expect(article).toHaveTextContent('3 of 4 free today');
    expect(article).toHaveTextContent('Green, 2025. Free today');
    expect(article).not.toHaveAttribute('data-gone');
  });

  it('change the bike, its line and the link, and open nothing', async () => {
    const { user } = renderPage([fourEvos]);
    const article = poster('VinFast Evo');
    const link = within(article).getByRole('link', { name: 'See the Evo' });
    expect(link).toHaveAttribute('href', '/bikes/vinfast-evo?bike=43T1-000.01');
    await user.click(chip(article, /^White/));
    expect(chip(article, /^White/)).toBeChecked();
    expect(onShow(article)).toEqual([srcOf('WHITE')]);
    expect(article).toHaveTextContent('White, 2024. Rented out');
    expect(link).toHaveAttribute('href', '/bikes/vinfast-evo?bike=43T1-000.04');
    // Others are free: the poster does not fade, and hangs no wall calendar.
    expect(article).not.toHaveAttribute('data-gone');
    expect(within(article).queryByRole('img')).toBeNull();
    // The one shown before stays laid, so it is back at once.
    await user.click(chip(article, /^Red/));
    expect(onShow(article)).toEqual([srcOf('RED')]);
    expect(laid(article)).toEqual([srcOf('RED'), srcOf('WHITE')]);
  });

  it('change the bike with the arrow keys', async () => {
    const { user } = renderPage([fourEvos]);
    const article = poster('VinFast Evo');
    await user.tab();
    expect(chip(article, /^Red/)).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(chip(article, /^Green/)).toBeChecked();
    expect(onShow(article)).toEqual([srcOf('GREEN')]);
  });

  it('load another bike’s photo only under the pointer, then show it at once', async () => {
    const { user } = renderPage([fourEvos]);
    const article = poster('VinFast Evo');
    expect(laid(article)).toEqual([srcOf('RED')]);
    await user.hover(chip(article, /^Black/));
    expect(laid(article)).toEqual([srcOf('RED'), srcOf('BLACK')]);
    expect(onShow(article)).toEqual([srcOf('RED')]);
    const black = article.querySelectorAll('img')[1];
    expect(black).toHaveAttribute('loading', 'eager');
    await user.click(chip(article, /^Black/));
    expect(onShow(article)).toEqual([srcOf('BLACK')]);
    expect(article.querySelectorAll('img')[1]).toBe(black);
  });

  it('never show the photo of another colour: without its own there is no bike', async () => {
    const { user } = renderPage([evoOf(bikes(RED, GREEN), [photoOf('RED')])]);
    const article = poster('VinFast Evo');
    await user.click(chip(article, /^Green/));
    expect(onShow(article)).toEqual([]);
    expect(article).toHaveTextContent('Green, 2025. Free today');
  });

  it('follow a choice made before the page’s script came', () => {
    const page = (
      <NextIntlClientProvider locale="en" messages={MESSAGES.en}>
        <BikeListPage
          models={[fourEvos]}
          locale="en"
          site={siteFixture({ rates: RATES })}
          now={NOW}
          boxes={{}}
        />
      </NextIntlClientProvider>
    );
    const container = document.createElement('div');
    container.innerHTML = renderToString(page);
    document.body.append(container);
    // The browser alone checks the radio: nothing listens yet.
    chip(poster('VinFast Evo'), /^Black/).click();
    render(page, { container, hydrate: true });
    const article = poster('VinFast Evo');
    expect(chip(article, /^Black/)).toBeChecked();
    expect(onShow(article)).toEqual([srcOf('BLACK')]);
    expect(article).toHaveTextContent('Black, 2023. Free today');
  });

  it('keep a narrow poster narrow when one is chosen', async () => {
    const { user } = renderPage([fourEvos, leadOut]);
    const narrow = poster('Honda Lead');
    await user.click(chip(narrow, /^Green/));
    expect(narrow).not.toHaveAttribute('data-open');
    expect(poster('VinFast Evo')).toHaveAttribute('data-open', 'true');
  });

  it('show one chip that cannot be chosen for a model’s only bike', () => {
    renderPage([evoOf(bikes(RED))]);
    const article = poster('VinFast Evo');
    expect(within(article).queryByRole('radio')).toBeNull();
    expect(
      within(article).getByRole('img', { name: 'Red, 2025, 43T1-000.01, free today' }),
    ).toBeInTheDocument();
    expect(article).toHaveTextContent('Available today');
    expect(within(article).getByRole('link')).toHaveAttribute('href', '/bikes/vinfast-evo');
  });

  it('are not there while the api lists no bikes', () => {
    renderPage([evoOf([])]);
    const article = poster('VinFast Evo');
    expect(article).not.toHaveAttribute('data-units');
    expect(within(article).queryByRole('group')).toBeNull();
    expect(onShow(article)).toEqual([srcOf('RED')]);
    expect(article).toHaveTextContent('Available today');
    expect(within(article).getByRole('link')).toHaveAttribute('href', '/bikes/vinfast-evo');
  });

  it('give the rest of ten bikes one chip that leads to the bike’s page', () => {
    const ten = Array.from({ length: 10 }, (_, index) => ({ ...RED, modelYear: 2025 - index }));
    renderPage([evoOf(bikes(...ten))]);
    const article = poster('VinFast Evo');
    expect(chips(article).map((radio) => radio.closest('[data-wide-only]') !== null)).toEqual([
      false,
      false,
      false,
      true,
    ]);
    const open = within(article).getByRole('link', { name: '6 more bikes' });
    const narrow = within(article).getByRole('link', { name: '7 more bikes' });
    expect(open).toHaveTextContent('+6');
    expect(narrow).toHaveTextContent('+7');
    for (const more of [open, narrow]) expect(more).toHaveAttribute('href', '/bikes/vinfast-evo');
  });

  it('stay where they are on a narrow poster when another of them is chosen', async () => {
    const ten = Array.from({ length: 10 }, (_, index) => ({ ...RED, modelYear: 2025 - index }));
    const { user } = renderPage([evoOf(bikes(...ten))]);
    const article = poster('VinFast Evo');
    const inNarrow = () =>
      chips(article).flatMap((radio, place) =>
        radio.closest('[data-wide-only]') === null ? [place] : [],
      );
    expect(inNarrow()).toEqual([0, 1, 2]);
    // Chosen on the open poster, the fourth takes a place on the narrow one, and keeps it.
    await user.click(chip(article, /2022/));
    expect(inNarrow()).toEqual([0, 1, 3]);
    await user.click(chip(article, /2025/));
    expect(inNarrow()).toEqual([0, 1, 3]);
    await user.click(chip(article, /2023/));
    expect(inNarrow()).toEqual([0, 1, 2]);
  });

  it('show five bikes on an open poster, and three with "+2" on a narrow one', () => {
    renderPage([evoOf(bikes(RED, GREEN, BLACK, { ...RED, modelYear: 2022 }, WHITE))]);
    const article = poster('VinFast Evo');
    expect(chips(article)).toHaveLength(5);
    expect(article.querySelectorAll('[data-wide-only]')).toHaveLength(2);
    expect(within(article).getByRole('link', { name: '2 more bikes' })).toHaveTextContent('+2');
  });

  it('hand the keyboard of an opened poster to the link of its bike, not to the rest', async () => {
    const ten = Array.from({ length: 10 }, (_, index) => ({ ...RED, modelYear: 2025 - index }));
    const { user } = renderPage([
      fourEvos,
      { ...rentedLead, units: bikes(...ten.map((unit) => ({ ...unit, availability: FIXING }))) },
    ]);
    await user.click(screen.getByRole('button', { name: 'Show the Honda Lead' }));
    expect(within(poster('Honda Lead')).getByRole('link', { name: 'See the Lead' })).toHaveFocus();
  });
});

describe('a colour with no photo on a poster', () => {
  const BLUE: Partial<Unit> = { color: 'BLUE', modelYear: 2024 };
  const boxes = { [srcOf('RED')]: BOX };
  const OUTLINE = 'The shape of a VinFast Evo in blue paint';
  const only = [photoOf('RED')];

  it('is drawn as an outline in its paint when chosen, and gives way to the photo again', async () => {
    const { user } = renderPage([evoOf(bikes(RED, BLUE), only)], { boxes });
    const article = poster('VinFast Evo');
    expect(within(article).queryByRole('img')).toBeNull();
    expect(within(article).queryByText('No photo yet')).toBeNull();
    await user.click(chip(article, /^Blue/));
    expect(within(article).getByRole('img', { name: OUTLINE })).toBeInTheDocument();
    expect(within(article).getByText('No photo yet')).toBeInTheDocument();
    expect(onShow(article)).toEqual([]);
    // The photo stays laid, and the outline takes only its map: nothing new is fetched.
    expect(laid(article)).toEqual([srcOf('RED')]);
    await user.click(chip(article, /^Red/));
    expect(within(article).queryByRole('img')).toBeNull();
    expect(onShow(article)).toEqual([srcOf('RED')]);
  });

  it('is drawn from the first HTML when the poster starts with it', () => {
    const units = bikes({ ...RED, availability: back('2027-01-03') }, BLUE);
    const html = renderToString(
      <NextIntlClientProvider locale="en" messages={MESSAGES.en}>
        <BikeListPage
          models={[evoOf(units, only)]}
          locale="en"
          site={siteFixture({ rates: RATES })}
          now={NOW}
          boxes={boxes}
        />
      </NextIntlClientProvider>,
    );
    expect(html).toContain(OUTLINE);
    expect(html).toContain('No photo yet');
    expect(html).not.toContain('<img');
  });

  it('fades with the poster of a model that is rented out, under its calendar', () => {
    const units = bikes({ ...BLUE, availability: back('2027-01-03') });
    renderPage([{ ...evoOf(units, only), availability: back('2027-01-03') }], { boxes });
    const article = poster('VinFast Evo');
    expect(article).toHaveAttribute('data-gone', 'true');
    expect(within(article).getByRole('img', { name: OUTLINE })).toBeInTheDocument();
    expect(within(article).getByRole('img', { name: 'Back on 3 January' })).toBeInTheDocument();
  });

  it('leaves the giant word alone for a model with no photo at all', () => {
    renderPage([evoOf(bikes(BLUE), [])], { boxes });
    const article = poster('VinFast Evo');
    expect(within(article).queryByRole('img', { name: OUTLINE })).toBeNull();
    expect(within(article).queryByText('No photo yet')).toBeNull();
  });
});

describe('a poster with every bike out', () => {
  it('fades under the calendar of the first one back, with no chip chosen yet', () => {
    renderPage([fourEvos, leadOut]);
    const article = poster('Honda Lead');
    expect(article).toHaveAttribute('data-gone', 'true');
    expect(chips(article).some(({ checked }) => checked)).toBe(false);
    expect(onShow(article)).toEqual([srcOf('RED')]);
    expect(within(article).getByRole('img', { name: 'Back on 31 December' })).toBeInTheDocument();
    expect(within(article).getByRole('link')).toHaveAttribute('href', '/bikes/honda-lead');
  });

  it('hangs what the chosen bike says: its day, the workshop’s sign, or nothing', async () => {
    const { user } = renderPage([fourEvos, leadOut]);
    const article = poster('Honda Lead');
    await user.click(chip(article, /^Green/));
    expect(within(article).getByRole('img', { name: 'Back on 2 January' })).toBeInTheDocument();
    expect(within(article).getByRole('link')).toHaveAttribute(
      'href',
      '/bikes/honda-lead?bike=43T1-000.02',
    );
    await user.click(chip(article, /^Black/));
    expect(within(article).getByRole('img', { name: 'In maintenance' })).toBeInTheDocument();
    await user.click(chip(article, /^White/));
    expect(within(article).queryByRole('img')).toBeNull();
  });

  it('leaves room for a calendar or a sign only when the poster starts with one', () => {
    renderPage([leadOut, { ...overdueLead, slug: 'late-lead', name: 'Late Lead' }]);
    expect(poster('Honda Lead')).toHaveAttribute('data-marked', 'true');
    expect(poster('Late Lead')).not.toHaveAttribute('data-marked');
  });

  it('makes room when the chosen bike hangs a sign on a poster that had none', async () => {
    const { user } = renderPage([
      {
        ...overdueLead,
        photos: PHOTOS,
        units: bikes({ ...RED, availability: back(null) }, { ...GREEN, availability: FIXING }),
      },
    ]);
    const article = poster('Honda Lead');
    expect(article).not.toHaveAttribute('data-marked');
    await user.click(chip(article, /^Green/));
    expect(within(article).getByRole('img', { name: 'In maintenance' })).toBeInTheDocument();
    expect(article).toHaveAttribute('data-marked', 'true');
    // Nothing hangs over an overdue bike: it takes the whole poster again.
    await user.click(chip(article, /^Red/));
    expect(within(article).queryByRole('img')).toBeNull();
    expect(article).not.toHaveAttribute('data-marked');
  });

  it('makes the heading small only for a calendar or a sign', () => {
    const board = () => screen.getByRole('heading', { level: 1 }).parentElement;
    const { unmount } = renderPage([overdueLead]);
    expect(board()).not.toHaveAttribute('data-marked');
    unmount();
    renderPage([rentedLead]);
    expect(board()).toHaveAttribute('data-marked', 'true');
  });
});
