import type { PublicBikeModel } from '@motorent/contracts/public-site';
import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Locale } from '~/config/i18n';
import { bikeModelFixture, siteFixture } from '~/testing/msw/public-api';
import { renderWithIntl } from '~/testing/render';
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
