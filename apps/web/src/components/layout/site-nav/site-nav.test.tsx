import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithIntl } from '~/testing/render';
import { SiteNav } from './site-nav';

vi.mock('~/i18n/navigation', async () =>
  (await import('~/testing/navigation-mock')).navigationMock('/bikes/honda-lead'),
);

describe('SiteNav', () => {
  it('links to the bikes and the prices, marking the current page', () => {
    renderWithIntl(<SiteNav placement="pill" showGuides={false} showFaq={false} />);
    const nav = screen.getByRole('navigation', { name: 'Main' });
    expect(nav).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Bikes' })).toHaveAttribute('href', '/bikes');
    expect(screen.getByRole('link', { name: 'Bikes' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Prices' })).toHaveAttribute('href', '/prices');
    expect(screen.getByRole('link', { name: 'Prices' })).not.toHaveAttribute('aria-current');
  });

  it('shows the guides and the questions only when the language has them', () => {
    const { unmount } = renderWithIntl(<SiteNav placement="pill" showGuides showFaq />);
    expect(screen.getByRole('link', { name: 'Guides' })).toHaveAttribute('href', '/guides');
    expect(screen.getByRole('link', { name: 'FAQ' })).toHaveAttribute('href', '/faq');
    unmount();
    renderWithIntl(<SiteNav placement="pill" showGuides showFaq={false} />, { locale: 'vi' });
    expect(screen.getByRole('link', { name: 'Cẩm nang' })).toHaveAttribute('href', '/guides');
    expect(screen.queryByRole('link', { name: 'Hỏi đáp' })).not.toBeInTheDocument();
  });

  it('leaves both out when the language has none', () => {
    renderWithIntl(<SiteNav placement="menu" showGuides={false} showFaq={false} />, {
      locale: 'ko',
    });
    expect(screen.getAllByRole('link')).toHaveLength(2);
  });
});
