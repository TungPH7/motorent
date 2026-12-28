import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithIntl } from '~/testing/render';
import { siteFixture } from '~/testing/msw/public-api';
import { SiteFooter } from './site-footer';

vi.mock('~/i18n/navigation', async () =>
  (await import('~/testing/navigation-mock')).navigationMock(),
);

describe('SiteFooter', () => {
  it("shows the shop's contacts, hours and year from the api", () => {
    renderWithIntl(<SiteFooter site={siteFixture()} year={2026} livePages={[]} />);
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

  it('is never what the browser keeps still while the page grows above it', () => {
    const { container } = renderWithIntl(
      <SiteFooter site={siteFixture()} year={2026} livePages={[]} />,
    );
    // In the HTML itself: WebKit keeps the anchor it chose before a later rule (home-story.spec.ts).
    expect(container.querySelector('footer')).toHaveStyle({ overflowAnchor: 'none' });
  });

  it('offers the cookie settings only while measurement is on', () => {
    const { rerender } = renderWithIntl(
      <SiteFooter site={siteFixture()} year={2026} livePages={[]} />,
    );
    expect(screen.queryByRole('button', { name: 'Cookie settings' })).not.toBeInTheDocument();
    rerender(<SiteFooter site={siteFixture()} year={2026} livePages={[]} showCookieSettings />);
    expect(screen.getByRole('button', { name: 'Cookie settings' })).toBeInTheDocument();
  });

  it('links to the privacy policy', () => {
    renderWithIntl(<SiteFooter site={siteFixture()} year={2026} livePages={[]} />);
    expect(screen.getByRole('link', { name: 'Privacy' })).toHaveAttribute('href', '/privacy');
  });

  it('links the live pages in the order of the site, and Privacy even when none is live', () => {
    renderWithIntl(<SiteFooter site={siteFixture()} year={2026} livePages={['FAQ', 'ABOUT']} />);
    const names = screen
      .getAllByRole('link')
      .map((link) => link.textContent)
      .filter((name) => ['About', 'Contact', 'FAQ', 'Terms', 'Privacy'].includes(name ?? ''));
    expect(names).toEqual(['About', 'FAQ', 'Privacy']);
    expect(screen.getByRole('link', { name: 'About' })).toHaveAttribute('href', '/about');
    expect(screen.queryByRole('link', { name: 'Terms' })).not.toBeInTheDocument();
  });

  it('leaves out what the shop has not set, headings included', () => {
    renderWithIntl(
      <SiteFooter
        site={siteFixture({ phone: '', address: '', email: '', openingHours: null })}
        year={2026}
        livePages={[]}
      />,
    );
    expect(screen.queryByRole('heading', { name: 'Contact' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Opening hours' })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Languages' })).toBeInTheDocument();
  });
});
