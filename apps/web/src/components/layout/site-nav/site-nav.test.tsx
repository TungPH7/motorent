import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithIntl } from '~/testing/render';
import { SiteNav } from './site-nav';

vi.mock('~/i18n/navigation', async () =>
  (await import('~/testing/navigation-mock')).navigationMock('/bikes/honda-lead'),
);

describe('SiteNav', () => {
  it('links to the bikes and the prices, marking the current page', () => {
    renderWithIntl(<SiteNav showGuides={false} />);
    const nav = screen.getByRole('navigation', { name: 'Main' });
    expect(nav).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Bikes' })).toHaveAttribute('href', '/bikes');
    expect(screen.getByRole('link', { name: 'Bikes' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Prices' })).toHaveAttribute('href', '/prices');
    expect(screen.getByRole('link', { name: 'Prices' })).not.toHaveAttribute('aria-current');
  });

  it('shows the guides link only when the language has a guide', () => {
    const { unmount } = renderWithIntl(<SiteNav showGuides />);
    expect(screen.getByRole('link', { name: 'Travel guide' })).toHaveAttribute('href', '/guides');
    unmount();
    renderWithIntl(<SiteNav showGuides />, { locale: 'vi' });
    expect(screen.getByRole('link', { name: 'Cẩm nang' })).toHaveAttribute('href', '/guides');
  });

  it('leaves the guides link out when the language has none', () => {
    renderWithIntl(<SiteNav showGuides={false} />, { locale: 'ko' });
    expect(screen.queryByRole('link', { name: '여행 가이드' })).not.toBeInTheDocument();
    expect(screen.getAllByRole('link')).toHaveLength(2);
  });
});
