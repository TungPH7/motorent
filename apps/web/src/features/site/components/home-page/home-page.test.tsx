import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { bikeModelFixture, siteFixture, modelPhotoFixture } from '~/testing/msw/public-api';
import { renderWithIntl } from '~/testing/render';
import { HomePage } from './home-page';

vi.mock('~/i18n/navigation', async () =>
  (await import('~/testing/navigation-mock')).navigationMock(),
);

const NOW = new Date('2026-12-13T06:00:00Z');
const PHOTO = [modelPhotoFixture('https://photos.test/public/bike-models/evo/p1.jpg')];

describe('HomePage', () => {
  it('leads with the title, the electric bike photo, the bikes and the cheapest price', () => {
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
    expect(
      screen.getByRole('heading', { level: 1, name: 'Motorbike rental in Da Nang' }),
    ).toBeInTheDocument();
    const still = screen.getByRole('img', { name: 'VinFast Evo' });
    // The LCP candidate: fetched at once and first, without a preload that would take the
    // connection the stylesheets need.
    expect(still).toHaveAttribute('loading', 'eager');
    expect(still).toHaveAttribute('fetchpriority', 'high');
    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual([
      'Honda Lead',
      'VinFast Evo',
    ]);
    expect(screen.getByText('Bikes from ₫150,000 a day')).toBeInTheDocument();
    expect(screen.getByText('Free delivery within 2 km')).toBeInTheDocument();
  });

  it('gives the hero photo its depth map, so it can come alive', () => {
    const base = 'https://photos.test/public/bike-models/evo';
    renderWithIntl(
      <HomePage
        site={siteFixture()}
        models={[
          bikeModelFixture({
            slug: 'evo',
            name: 'VinFast Evo',
            type: 'ELECTRIC',
            photos: [
              { ...modelPhotoFixture(`${base}/p1.jpg`), depthUrl: `${base}/p1.depth-a1.png` },
            ],
          }),
        ]}
        locale="en"
        now={NOW}
      />,
    );
    const frame = screen.getByRole('img', { name: 'VinFast Evo' }).parentElement;
    expect(frame).toHaveAttribute('data-depth');
    expect(frame).toHaveStyle({
      '--living-photo-depth': 'url("/photos/bike-models/evo/p1.depth-a1.png")',
    });
    // Not in a scroller: a sideways drag turns the bike (touch-action: pan-y).
    expect(frame).not.toHaveAttribute('data-in-scroller');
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
      const layer = container.querySelector('[aria-hidden="true"] svg')?.parentElement;
      expect(layer).toBeInTheDocument();
      const hero = layer?.parentElement;
      const title = screen.getByRole('heading', { level: 1 });
      expect(hero?.tagName).toBe('SECTION');
      expect(hero).toContainElement(title);
      // The layer comes first in the hero; the text block is positioned above it (styles.copy).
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
