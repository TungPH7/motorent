import { screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { bikeModelFixture, siteFixture, modelPhotoFixture } from '~/testing/msw/public-api';
import { renderWithIntl } from '~/testing/render';
import { HOME_HERO_ID } from '../home-hero/home-hero-id';
import { HomePage } from './home-page';

vi.mock('~/i18n/navigation', async () =>
  (await import('~/testing/navigation-mock')).navigationMock(),
);

const NOW = new Date('2026-12-13T06:00:00Z');
const BASE = 'https://photos.test/public/bike-models/evo';
const PHOTO = [modelPhotoFixture(`${BASE}/p1.jpg`)];
const WIDE = { url: 'https://photos.test/public/shop/shop/wide.jpg', width: 2400, height: 1350 };

const hero = () => document.getElementById(HOME_HERO_ID) ?? document.body;
const islands = () => screen.getByRole('heading', { level: 2, name: /corners? of Da Nang/ });

describe('HomePage', () => {
  it('leads with the hero, then the bikes on their islands', () => {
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
    const title = screen.getByRole('heading', { level: 1, name: 'Motorbike rental in Da Nang.' });
    expect(hero()).toContainElement(title);
    // Without a rider photo, the hero shows the electric bike's photo, as before plan 5b.
    expect(within(hero()).getByRole('img', { name: 'VinFast Evo' })).toBeInTheDocument();
    // Only the model with a photo has an island.
    expect(islands()).toHaveTextContent('One bike, one corner of Da Nang.');
    expect(
      title.compareDocumentPosition(islands()) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      within(screen.getByRole('list', { name: 'Bikes' }))
        .getAllByRole('button')
        .map((button) => button.textContent),
    ).toEqual([expect.stringContaining('VinFast Evo')]);
  });

  it('renders the island section instead of the model grid', () => {
    const { container } = renderWithIntl(
      <HomePage
        site={siteFixture()}
        models={[
          bikeModelFixture({ photos: [modelPhotoFixture(`${BASE}/lead.jpg`)] }),
          bikeModelFixture({ slug: 'evo', name: 'VinFast Evo', photos: PHOTO }),
        ]}
        locale="en"
        now={NOW}
      />,
    );
    expect(islands()).toHaveTextContent('Two bikes, two corners of Da Nang.');
    // No model cards: no card headings, no card articles, no "Our bikes today" grid.
    expect(screen.queryAllByRole('heading', { level: 3 })).toEqual([]);
    expect(container.querySelector('article')).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Our bikes today' })).not.toBeInTheDocument();
  });

  it('renders the story slot after the island section', () => {
    renderWithIntl(
      <HomePage
        site={siteFixture()}
        models={[bikeModelFixture({ slug: 'evo', name: 'VinFast Evo', photos: PHOTO })]}
        locale="en"
        now={NOW}
        story={<div data-testid="story" />}
      />,
    );
    const section = islands().closest('section');
    expect(section?.nextElementSibling).toBe(screen.getByTestId('story'));
  });

  it('the old prices section is gone: the story tells the prices and the delivery', () => {
    const { container } = renderWithIntl(
      <HomePage site={siteFixture()} models={[bikeModelFixture()]} locale="en" now={NOW} />,
    );
    // Without a photo there are no islands: only the hero is left.
    expect(container.querySelectorAll('main > *')).toHaveLength(1);
    expect(screen.queryAllByRole('heading', { level: 2 })).toEqual([]);
    expect(screen.queryByRole('link', { name: 'All prices and delivery' })).not.toBeInTheDocument();
  });

  it('hides the section with no model photos', () => {
    renderWithIntl(
      <HomePage
        site={siteFixture()}
        models={[bikeModelFixture(), bikeModelFixture({ slug: 'evo', name: 'VinFast Evo' })]}
        locale="en"
        now={NOW}
      />,
    );
    expect(
      screen.queryByRole('heading', { level: 2, name: /corners? of Da Nang/ }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Bikes' })).not.toBeInTheDocument();
    // The hero still leads to the bikes.
    expect(screen.getByRole('link', { name: 'See the bikes' })).toHaveAttribute('href', '/bikes');
  });

  it('renders no living photo in the hero: the island section has the page’s one', () => {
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
    expect(container.querySelectorAll('[data-depth]')).toHaveLength(1);
    expect(container.querySelector('[data-depth]')).toHaveAttribute('data-cutout');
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

  it('stays a text page without bikes or photos', () => {
    renderWithIntl(<HomePage site={siteFixture()} models={[]} locale="en" now={NOW} />);
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Bikes' })).not.toBeInTheDocument();
  });

  it('the old rating section is gone: the story shows the Google rating', () => {
    const { container } = renderWithIntl(
      <HomePage
        site={siteFixture({
          googleRating: { stars: 4.8, reviewCount: 120 },
          googleReviewUrl: 'https://g.page/r/example/review',
        })}
        models={[]}
        locale="en"
        now={NOW}
      />,
    );
    // Without a photo there are no islands: only the hero is left.
    expect(container.querySelectorAll('main > *')).toHaveLength(1);
    expect(container).not.toHaveTextContent('4.8');
    expect(screen.queryByRole('link', { name: /Google/ })).not.toBeInTheDocument();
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
      const layer = container.querySelector<HTMLElement>('[class*="decor"]');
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
      expect(container.querySelector('[class*="decor"]')).toBeNull();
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

    it('is not there without a theme: only the pill stands above the title', () => {
      renderWithIntl(
        <HomePage site={siteFixture({ activeTheme: null })} models={[]} locale="en" now={NOW} />,
      );
      expect(screen.queryByText('Happy Lunar New Year!')).not.toBeInTheDocument();
      const pill = screen.getByRole('heading', { level: 1 }).previousElementSibling;
      expect(pill).toHaveTextContent('Da Nang · Motorbike rental');
      expect(pill?.previousElementSibling).toBeNull();
    });
  });
});
