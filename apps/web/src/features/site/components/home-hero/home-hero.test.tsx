import type { PublicImage, Rates } from '@motorent/contracts/public-site';
import { screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { bikeModelFixture, modelPhotoFixture, siteFixture } from '~/testing/msw/public-api';
import { MESSAGES, renderWithIntl } from '~/testing/render';
import { HomeHero, type HomeHeroProps } from './home-hero';
import { HOME_HERO_ID } from './home-hero-id';

vi.mock('~/i18n/navigation', async () =>
  (await import('~/testing/navigation-mock')).navigationMock(),
);

const NOW = new Date('2026-12-13T06:00:00Z');
const RATES: Rates = {
  base: 'VND',
  perVnd: { USD: 0.0000393, EUR: 0.0000362, KRW: 0.0546, JPY: 0.00597, CNY: 0.000284 },
  fetchedAt: '2026-12-13T00:00:00.000Z',
};
const BUCKET = 'https://photos.test/public';
const WIDE: PublicImage = { url: `${BUCKET}/shop/shop/wide.jpg`, width: 2400, height: 1350 };
const TALL: PublicImage = { url: `${BUCKET}/shop/shop/tall.jpg`, width: 1200, height: 1500 };
const EVO = bikeModelFixture({
  slug: 'evo',
  name: 'VinFast Evo',
  type: 'ELECTRIC',
  dayVnd: 150_000,
  photos: [
    {
      ...modelPhotoFixture(`${BUCKET}/bike-models/evo/p1.jpg`),
      depthUrl: `${BUCKET}/bike-models/evo/p1.depth-a1.png`,
    },
  ],
});
const LEAD = bikeModelFixture({ dayVnd: 180_000 });

/** Intl writes no-break spaces; the tests read them as plain spaces. */
const plain = (text: string | null | undefined) => text?.replace(/[\u00a0\u202f]/g, ' ') ?? '';

function props(overrides: Partial<HomeHeroProps> = {}): HomeHeroProps {
  return {
    site: siteFixture({ homeHero: { wide: WIDE, tall: TALL } }),
    models: [LEAD, EVO],
    locale: 'en',
    now: NOW,
    ...overrides,
  };
}

/** The <picture>'s sources, by media query, and its image. */
function picture(container: HTMLElement) {
  const sources = [...container.querySelectorAll('picture source')];
  const tall = sources.find((source) => source.getAttribute('media')?.includes('max-width'));
  const wide = sources.find((source) => source.getAttribute('media')?.includes('min-width'));
  return { sources, tall, wide, img: container.querySelector('picture img') };
}

describe('HomeHero', () => {
  it('renders the H1 and lead in the server HTML', () => {
    const html = renderToString(
      <NextIntlClientProvider locale="en" messages={MESSAGES.en}>
        <HomeHero {...props()} />
      </NextIntlClientProvider>,
    );
    const page = new DOMParser().parseFromString(html, 'text/html');
    const hero = page.getElementById(HOME_HERO_ID);
    const title = hero?.querySelector('h1');
    expect(title?.textContent).toBe('Motorbike rental in Da Nang.');
    // The LCP text: never hidden or faded in, so it paints with the first frame.
    expect(title?.hasAttribute('hidden')).toBe(false);
    expect(title?.hasAttribute('style')).toBe(false);
    expect(hero?.textContent).toContain('Scooters and electric bikes, delivered to your hotel.');
  });

  it('uses the tall source below 48rem and the wide source above, with width and height', () => {
    const { container } = renderWithIntl(<HomeHero {...props()} />);
    const { tall, wide, img } = picture(container);
    expect(container.querySelector(`#${HOME_HERO_ID}`)).not.toHaveAttribute('data-photo-only');
    expect(tall).toHaveAttribute('media', '(max-width: 47.99rem)');
    expect(tall?.getAttribute('srcset')).toContain(
      encodeURIComponent('/photos/shop/shop/tall.jpg'),
    );
    expect(tall).toHaveAttribute('width', '1200');
    expect(tall).toHaveAttribute('height', '1500');
    expect(wide).toHaveAttribute('media', '(min-width: 48rem)');
    expect(wide?.getAttribute('srcset')).toContain(
      encodeURIComponent('/photos/shop/shop/wide.jpg'),
    );
    expect(wide).toHaveAttribute('width', '2400');
    expect(wide).toHaveAttribute('height', '1350');
    // Decorative: the H1 says what the page is. The LCP candidate on most screens: fetched at
    // once and first.
    expect(img).toHaveAttribute('alt', '');
    expect(img).toHaveAttribute('width', '2400');
    expect(img).toHaveAttribute('height', '1350');
    expect(img).toHaveAttribute('loading', 'eager');
    expect(img).toHaveAttribute('fetchpriority', 'high');
    expect(img?.getAttribute('src')).toContain(encodeURIComponent('/photos/shop/shop/wide.jpg'));
  });

  it('uses the wide image for both when only wide exists', () => {
    const { container } = renderWithIntl(
      <HomeHero {...props({ site: siteFixture({ homeHero: { wide: WIDE, tall: null } }) })} />,
    );
    const { tall, wide } = picture(container);
    expect(tall?.getAttribute('srcset')).toContain(
      encodeURIComponent('/photos/shop/shop/wide.jpg'),
    );
    expect(tall).toHaveAttribute('width', '2400');
    expect(tall).toHaveAttribute('height', '1350');
    expect(wide?.getAttribute('srcset')).toBe(tall?.getAttribute('srcset'));
    // The phone's crop keeps what the wide photo frames (home-hero.module.css).
    expect(container.querySelector(`#${HOME_HERO_ID}`)).toHaveAttribute('data-photo-only', 'wide');
  });

  it('without hero images shows the hero model photo and no canvas', () => {
    const { container } = renderWithIntl(
      <HomeHero {...props({ site: siteFixture({ homeHero: { wide: null, tall: null } }) })} />,
    );
    expect(container.querySelector('picture')).toBeNull();
    const still = screen.getByRole('img', { name: 'VinFast Evo' });
    expect(still).toHaveAttribute('loading', 'eager');
    expect(still).toHaveAttribute('fetchpriority', 'high');
    // The living photo moved to the island section: one WebGL canvas a page (spec §5.7.1).
    expect(container.querySelector('canvas')).toBeNull();
    expect(container.querySelector('[data-depth]')).toBeNull();
  });

  it('falls back to the model photo when the site may not serve the hero image', () => {
    const elsewhere = { ...WIDE, url: `${BUCKET}/contracts/c1/wide.jpg` };
    const { container } = renderWithIntl(
      <HomeHero {...props({ site: siteFixture({ homeHero: { wide: elsewhere, tall: null } }) })} />,
    );
    expect(container.querySelector('picture')).toBeNull();
    expect(screen.getByRole('img', { name: 'VinFast Evo' })).toBeInTheDocument();
  });

  it('price card shows the lowest day price and the estimate', () => {
    renderWithIntl(<HomeHero {...props({ site: siteFixture({ rates: RATES }) })} />);
    const price = screen.getByText('150.000 ₫').closest('p');
    expect(plain(price?.textContent)).toBe('from 150.000 ₫ /day ≈ US$6');
    expect(screen.getByText('Available today')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'See the bikes' })).toHaveAttribute('href', '/bikes');
    expect(screen.getByRole('link', { name: 'Prices' })).toHaveAttribute('href', '/prices');
  });

  it('writes the price in the order of the page language, without an estimate in Vietnamese', () => {
    renderWithIntl(<HomeHero {...props({ site: siteFixture({ rates: RATES }), locale: 'vi' })} />, {
      locale: 'vi',
    });
    const price = screen.getByText('150.000 ₫', { normalizer: plain }).closest('p');
    expect(plain(price?.textContent)).toBe('từ 150.000 ₫ /ngày');
  });

  it('hides "Available today" when no bike is free today', () => {
    const rented = { status: 'BACK_ON' as const, availableFrom: '2026-12-15T02:00:00.000Z' };
    renderWithIntl(
      <HomeHero
        {...props({
          models: [
            { ...LEAD, availability: rented },
            { ...EVO, availability: { status: 'MAINTENANCE', availableFrom: null } },
          ],
        })}
      />,
    );
    expect(screen.queryByText('Available today')).not.toBeInTheDocument();
    expect(screen.getByText('150.000 ₫')).toBeInTheDocument();
  });

  it('shows no price without a priced model, and stays a text hero without models', () => {
    const { container } = renderWithIntl(
      <HomeHero {...props({ site: siteFixture(), models: [] })} />,
    );
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    expect(screen.queryByText(/\/day/)).not.toBeInTheDocument();
    expect(container.querySelector('img')).toBeNull();
  });

  it('keeps the holiday greeting when a theme is on', () => {
    const { container } = renderWithIntl(
      <HomeHero {...props({ site: siteFixture({ activeTheme: 'TET' }) })} />,
    );
    const greeting = screen.getByText('Happy Lunar New Year!');
    const title = screen.getByRole('heading', { level: 1 });
    expect(screen.queryByText('Da Nang · Motorbike rental')).not.toBeInTheDocument();
    expect(greeting.compareDocumentPosition(title) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // The drawings stand in the hero, behind its text.
    const layer = container.querySelector('[aria-hidden="true"] svg')?.parentElement;
    expect(container.querySelector(`#${HOME_HERO_ID}`)).toContainElement(layer ?? null);
  });

  it('has no greeting and no drawings without a theme: the pill says where and what', () => {
    const { container } = renderWithIntl(
      <HomeHero {...props({ site: siteFixture({ activeTheme: null }) })} />,
    );
    expect(screen.queryByText('Happy Lunar New Year!')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 }).previousElementSibling).toHaveTextContent(
      'Da Nang · Motorbike rental',
    );
    expect(container.querySelector('[aria-hidden="true"] svg')).toBeNull();
  });

  it('puts the ring chat button in the hero', () => {
    renderWithIntl(
      <HomeHero
        {...props({
          site: siteFixture({ chatChannels: [{ app: 'WHATSAPP', handle: '84905000111' }] }),
        })}
      />,
    );
    expect(screen.getByRole('link', { name: 'Chat on WhatsApp' })).toBeInTheDocument();
  });
});
