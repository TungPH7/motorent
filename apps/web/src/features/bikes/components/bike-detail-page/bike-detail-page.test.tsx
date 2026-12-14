import { screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { bikeModelFixture } from '~/testing/msw/public-api';
import { renderWithIntl } from '~/testing/render';
import { BikeDetailPage } from './bike-detail-page';

vi.mock('~/i18n/navigation', async () =>
  (await import('~/testing/navigation-mock')).navigationMock(),
);

const NOW = new Date('2026-12-13T06:00:00Z');
const detail = (overrides: Parameters<typeof bikeModelFixture>[0] = {}) =>
  renderWithIntl(
    <BikeDetailPage model={bikeModelFixture(overrides)} locale="en" rates={null} now={NOW} />,
  );

describe('BikeDetailPage', () => {
  it('loads its first photo at once, first in line, and the others when scrolled to', () => {
    const base = 'https://photos.test/public/bike-models/lead';
    detail({ photos: [{ url: `${base}/1.jpg` }, { url: `${base}/2.jpg` }] });
    const [first, second] = screen.getAllByRole('img', { name: /^Honda Lead, photo/ });
    expect(first).toHaveAttribute('loading', 'eager');
    expect(first).toHaveAttribute('fetchpriority', 'high');
    expect(second).toHaveAttribute('loading', 'lazy');
  });

  it('shows only the plans the shop offers', () => {
    detail({ weekVnd: 0, hourVnd: 0 });
    expect(screen.getByRole('heading', { level: 1, name: 'Honda Lead' })).toBeInTheDocument();
    const plans = screen.getByRole('region', { name: 'Prices' });
    expect(within(plans).getByText('Per day')).toBeInTheDocument();
    expect(within(plans).getByText('Per month')).toBeInTheDocument();
    expect(within(plans).queryByText('Per week')).not.toBeInTheDocument();
    expect(within(plans).queryByText('Per hour')).not.toBeInTheDocument();
    expect(within(plans).getByText('₫2,000,000')).toBeInTheDocument();
    expect(plans).not.toHaveTextContent(/₫0\b/);
  });

  it('says in words that the model needs no deposit, instead of ₫0', () => {
    detail({ depositVnd: 0 });
    const plans = screen.getByRole('region', { name: 'Prices' });
    expect(within(plans).getByText('Deposit').nextElementSibling).toHaveTextContent('None');
    expect(plans).not.toHaveTextContent(/₫0\b/);
  });

  it('lists only the specs that are known', () => {
    detail({ motorWatts: null, rangeKm: null });
    const specs = screen.getByRole('region', { name: 'Specs' });
    expect(within(specs).getByText('125 cc')).toBeInTheDocument();
    expect(within(specs).getByText('760 mm')).toBeInTheDocument();
    expect(within(specs).queryByText('Motor')).not.toBeInTheDocument();
    expect(within(specs).queryByText('Range')).not.toBeInTheDocument();
    expect(document.body).not.toHaveTextContent(/null|NaN|undefined/);
  });

  it("says today's status in words", () => {
    detail({ availability: { status: 'MAINTENANCE', availableFrom: null } });
    expect(screen.getByText('In maintenance')).toBeInTheDocument();
  });
});
