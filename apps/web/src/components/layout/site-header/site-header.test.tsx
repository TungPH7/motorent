import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithIntl } from '~/testing/render';
import { SiteHeader } from './site-header';

vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams() }));
vi.mock('~/i18n/navigation', async () =>
  (await import('~/testing/navigation-mock')).navigationMock(),
);

/** The navigations in the page: the pill's from 64rem, the menu's below; CSS shows one. */
const navigations = () => screen.getAllByRole('navigation', { name: 'Main', hidden: true });
const linkNames = (nav: HTMLElement) =>
  within(nav)
    .getAllByRole('link', { hidden: true })
    .map((link) => link.textContent);

describe('SiteHeader', () => {
  it('names the shop from the api, never a hard-coded name', () => {
    renderWithIntl(<SiteHeader shopName="Tiệm Thử" showGuides={false} showFaq={false} />);
    // The capitals are drawn by the stylesheet: the text stays as the shop wrote it.
    expect(screen.getByRole('link', { name: 'Tiệm Thử, home' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: 'Tiệm Thử, home' })).toHaveTextContent('Tiệm Thử');
  });

  it('falls back to a plain name in the page language when the api has none', () => {
    renderWithIntl(<SiteHeader shopName="" showGuides={false} showFaq={false} />, { locale: 'fr' });
    expect(screen.getByRole('banner')).toHaveTextContent('Location de motos');
  });

  it('lists the same pages in the pill and in the phone menu, in the order of the design', () => {
    renderWithIntl(<SiteHeader shopName="Tiệm Thử" showGuides showFaq />);
    expect(navigations().map(linkNames)).toEqual([
      ['Bikes', 'Prices', 'Guides', 'FAQ'],
      ['Bikes', 'Prices', 'Guides', 'FAQ'],
    ]);
  });

  it('leaves the guides and the questions out where the language has none', () => {
    renderWithIntl(<SiteHeader shopName="Tiệm Thử" showGuides={false} showFaq={false} />);
    expect(navigations().map(linkNames)).toEqual([
      ['Bikes', 'Prices'],
      ['Bikes', 'Prices'],
    ]);
  });

  it('keeps the languages and the light or dark switch in the closed menu', () => {
    const { container } = renderWithIntl(<SiteHeader shopName="Tiệm Thử" showGuides showFaq />);
    const menu = container.querySelector('details');
    expect(menu).not.toHaveAttribute('open');
    expect(menu?.querySelector('summary')).toHaveTextContent('EN · Language');
    const inMenu = within(menu as HTMLElement);
    expect(
      within(inMenu.getByRole('list', { name: 'Choose a language', hidden: true })).getAllByRole(
        'link',
        { hidden: true },
      ),
    ).toHaveLength(6);
    expect(
      inMenu.getByRole('button', { name: 'Switch to dark mode', hidden: true }),
    ).toBeInTheDocument();
  });

  it('tells the stylesheet how long the name runs, so a long one is set smaller in the notch', () => {
    renderWithIntl(<SiteHeader shopName="Motorent" showGuides={false} showFaq={false} />);
    expect(screen.getByRole('link', { name: 'Motorent, home' }).parentElement).toHaveStyle({
      '--wordmark-units': '8',
    });
  });
});

describe('the header styles', () => {
  const css = readFileSync(join(import.meta.dirname, 'site-header.module.css'), 'utf8');

  it('scroll away with the page: no bar follows the reader', () => {
    expect(css).not.toMatch(/position: (sticky|fixed)/);
  });
});
