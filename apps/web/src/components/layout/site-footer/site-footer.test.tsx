import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithIntl } from '~/testing/render';
import { siteFixture } from '~/testing/msw/public-api';
import { SiteFooter } from './site-footer';

vi.mock('~/i18n/navigation', () => ({
  usePathname: () => '/',
  getPathname: ({ locale, href }: { locale: string; href: string }) =>
    `/${locale}${href === '/' ? '' : href}`,
}));

describe('SiteFooter', () => {
  it("shows the shop's contacts, hours and year from the api", () => {
    renderWithIntl(<SiteFooter site={siteFixture()} year={2026} />);
    expect(screen.getByRole('link', { name: '+84 905 000 111' })).toHaveAttribute(
      'href',
      'tel:+84905000111',
    );
    expect(screen.getByRole('link', { name: 'hello@example.com' })).toHaveAttribute(
      'href',
      'mailto:hello@example.com',
    );
    expect(screen.getByText('Sunday').nextSibling).toHaveTextContent('Closed');
    expect(screen.getByText(/© 2026 Tiệm Thử/)).toBeInTheDocument();
  });

  it('leaves out what the shop has not set, headings included', () => {
    renderWithIntl(
      <SiteFooter
        site={siteFixture({ phone: '', address: '', email: '', openingHours: null })}
        year={2026}
      />,
    );
    expect(screen.queryByRole('heading', { name: 'Contact' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Opening hours' })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Languages' })).toBeInTheDocument();
  });
});
