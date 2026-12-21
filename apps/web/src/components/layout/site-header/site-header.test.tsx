import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithIntl } from '~/testing/render';
import { SiteHeader } from './site-header';

vi.mock('~/i18n/navigation', () => ({
  Link: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
  usePathname: () => '/',
  getPathname: ({ locale, href }: { locale: string; href: string }) =>
    `/${locale}${href === '/' ? '' : href}`,
}));

describe('SiteHeader', () => {
  it('names the shop from the api, never a hard-coded name', () => {
    renderWithIntl(<SiteHeader shopName="Tiệm Thử" showGuides={false} />);
    expect(screen.getByRole('link', { name: 'Tiệm Thử, home' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('banner')).toHaveTextContent('Tiệm Thử');
  });

  it('falls back to a plain name in the page language when the api has none', () => {
    renderWithIntl(<SiteHeader shopName="" showGuides={false} />, { locale: 'fr' });
    expect(screen.getByRole('banner')).toHaveTextContent('Location de motos');
  });

  it('hands the guides link on to the navigation', () => {
    renderWithIntl(<SiteHeader shopName="Tiệm Thử" showGuides />);
    expect(screen.getByRole('link', { name: 'Travel guide' })).toHaveAttribute('href', '/guides');
  });
});
