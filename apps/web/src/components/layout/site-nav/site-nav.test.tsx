import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithIntl } from '~/testing/render';
import { SiteNav } from './site-nav';

vi.mock('~/i18n/navigation', async () =>
  (await import('~/testing/navigation-mock')).navigationMock('/bikes/honda-lead'),
);

describe('SiteNav', () => {
  it('links to the bikes and the prices, marking the current page', () => {
    renderWithIntl(<SiteNav />);
    const nav = screen.getByRole('navigation', { name: 'Main' });
    expect(nav).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Bikes' })).toHaveAttribute('href', '/bikes');
    expect(screen.getByRole('link', { name: 'Bikes' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Prices' })).toHaveAttribute('href', '/prices');
    expect(screen.getByRole('link', { name: 'Prices' })).not.toHaveAttribute('aria-current');
  });
});
