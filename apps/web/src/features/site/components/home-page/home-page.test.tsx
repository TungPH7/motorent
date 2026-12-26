import { screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { bikeModelFixture, siteFixture, modelPhotoFixture } from '~/testing/msw/public-api';
import { renderWithIntl } from '~/testing/render';
import { HOME_HERO_ID } from '../home-hero/home-hero';
import { HomePage } from './home-page';

vi.mock('~/i18n/navigation', async () =>
  (await import('~/testing/navigation-mock')).navigationMock(),
);

const NOW = new Date('2026-12-13T06:00:00Z');
const BASE = 'https://photos.test/public/bike-models/evo';
const PHOTO = [modelPhotoFixture(`${BASE}/p1.jpg`)];
const WIDE = { url: 'https://photos.test/public/shop/shop/wide.jpg', width: 2400, height: 1350 };

const hero = () => document.getElementById(HOME_HERO_ID) ?? document.body;

describe('HomePage', () => {
  it('leads with the hero, then the bikes and the cheapest price', () => {
    renderWithIntl(
      <HomePage
        site={siteFixture()}
        models={[
          bikeModelFixture({ dayVnd: 180_000 }),
          bikeModelFixture({
            slug: 'evo',
            name: 'VinFast Evo',
            type: 'ELECTRIC',
            dayVnd: 150_000,
            photos: PHOTO,
          }),
        ]}
        locale="en"
        now={NOW}
      />,
    );
    const title = screen.getByRole('heading', { level: 1, name: 'Motorbike rental in Da Nang' });
    expect(hero()).toContainElement(title);
    // Without a rider photo, the hero shows the electric bike's photo, as before plan 5b.
    expect(within(hero()).getByRole('img', { name: 'VinFast Evo' })).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual([
      'Honda Lead',
      'VinFast Evo',
    ]);
    expect(screen.getByText('Bikes from ₫150,000 a day')).toBeInTheDocument();
    expect(screen.getByText('Free delivery within 2 km')).toBeInTheDocument();
  });

  it('renders no living photo in the hero', () => {
    const { container } = renderWithIntl(
      <HomePage
        site={siteFixture()}
        models={[
          bikeModelFixture({
            slug: 'evo',
            name: 'VinFast Evo',
            type: 'ELECTRIC',
            photos: [{ ...PHOTO[0]!, depthUrl: `${BASE}/p1.depth-a1.png` }],
          }),
        ]}
        locale="en"
        now={NOW}
      />,
    );
    // The bike's depth map is the island section's (spec §5.7.1): the hero's photo stays still.
    expect(hero().querySelector('[data-depth]')).toBeNull();
    expect(container.querySelector('canvas')).toBeNull();
  });

  it("shows the owner's rider photo in the hero when there is one", () => {
    renderWithIntl(
      <HomePage
        site={siteFixture({ homeHero: { wide: WIDE, tall: null } })}
        models={[bikeModelFixture({ slug: 'evo', type: 'ELECTRIC', photos: PHOTO })]}
        locale="en"
        now={NOW}
      />,
    );
    expect(hero().querySelector('picture img')).toHaveAttribute('alt', '');
    expect(within(hero()).queryByRole('img', { name: 'Honda Lead' })).not.toBeInTheDocument();
  });

  it('shows at most six models, and links to the full list', () => {
    const models = Array.from({ length: 9 }, (_, index) =>
      bikeModelFixture({ slug: `model-${index}`, name: `Model ${index}` }),
    );
    renderWithIntl(<HomePage site={siteFixture()} models={models} locale="en" now={NOW} />);
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(6);
    expect(screen.getAllByRole('link', { name: 'See the bikes' }).at(-1)).toHaveAttribute(
      'href',
      '/bikes',
    );
  });

  it('stays a text page without bikes or photos', () => {
    renderWithIntl(<HomePage site={siteFixture()} models={[]} locale="en" now={NOW} />);
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.getByText(/No bikes to show right now/)).toBeInTheDocument();
  });

  it('shows the Google rating after the bikes, and nothing without one', () => {
    const { unmount } = renderWithIntl(
      <HomePage
        site={siteFixture({ googleRating: { stars: 4.8, reviewCount: 120 } })}
        models={[]}
        locale="en"
        now={NOW}
      />,
    );
    expect(screen.getByRole('heading', { name: 'Rated on Google' })).toBeInTheDocument();
    unmount();
    renderWithIntl(
      <HomePage site={siteFixture({ googleRating: null })} models={[]} locale="en" now={NOW} />,
    );
    expect(screen.queryByRole('heading', { name: 'Rated on Google' })).not.toBeInTheDocument();
  });

  describe('the holiday decoration', () => {
    it('sits in the hero behind the text on a theme day', () => {
      const { container } = renderWithIntl(
        <HomePage
          site={siteFixture({ activeTheme: 'CHRISTMAS' })}
          models={[]}
          locale="en"
          now={NOW}
        />,
      );
      const layer = container.querySelector('[aria-hidden="true"] svg')?.parentElement ?? null;
      expect(layer).toBeInTheDocument();
      expect(hero()).toContainElement(layer);
      // The layer comes before the text; the text is positioned above it (home-hero.module.css).
      const title = screen.getByRole('heading', { level: 1 });
      const order = layer?.compareDocumentPosition(title) ?? 0;
      expect(order & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it('is not there without a theme', () => {
      const { container } = renderWithIntl(
        <HomePage site={siteFixture({ activeTheme: null })} models={[]} locale="en" now={NOW} />,
      );
      expect(container.querySelector('[aria-hidden="true"] svg')).toBeNull();
    });
  });

  describe('the holiday greeting', () => {
    it('sits above the title, in the language of the page', () => {
      renderWithIntl(
        <HomePage site={siteFixture({ activeTheme: 'TET' })} models={[]} locale="ko" now={NOW} />,
        { locale: 'ko' },
      );
      const greeting = screen.getByText('새해 복 많이 받으세요!');
      const title = screen.getByRole('heading', { level: 1 });
      expect(greeting.tagName).toBe('P');
      expect(
        greeting.compareDocumentPosition(title) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });

    it('is not there without a theme, and leaves no empty wrapper behind', () => {
      renderWithIntl(
        <HomePage site={siteFixture({ activeTheme: null })} models={[]} locale="en" now={NOW} />,
      );
      expect(screen.queryByText('Happy Lunar New Year!')).not.toBeInTheDocument();
      expect(screen.getByRole('heading', { level: 1 }).previousElementSibling).toBeNull();
    });
  });
});
