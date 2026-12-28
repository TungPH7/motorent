import type { Rates } from '@motorent/contracts/public-site';
import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { bikeModelFixture, modelPhotoFixture } from '~/testing/msw/public-api';
import { renderWithIntl } from '~/testing/render';
import { ModelCard } from './model-card';

vi.mock('~/i18n/navigation', () => ({
  Link: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

const NOW = new Date('2026-12-13T06:00:00Z');
const RATES: Rates = {
  base: 'VND',
  perVnd: { USD: 0.0000393, EUR: 0.0000362, KRW: 0.0546, JPY: 0.00597, CNY: 0.000284 },
  fetchedAt: '2026-12-13T00:00:00.000Z',
};
const PHOTO = [modelPhotoFixture('https://photos.test/public/bike-models/m1/p1.jpg')];

const card = (overrides: Parameters<typeof bikeModelFixture>[0] = {}) =>
  renderWithIntl(
    <ModelCard
      model={bikeModelFixture({ photos: PHOTO, ...overrides })}
      locale="en"
      rates={RATES}
      now={NOW}
      headingLevel={2}
    />,
  );

describe('ModelCard', () => {
  it('links to the model and shows its status in words', () => {
    card();
    expect(screen.getByRole('link')).toHaveAttribute('href', '/bikes/honda-lead');
    expect(screen.getByRole('heading', { level: 2, name: 'Honda Lead' })).toBeInTheDocument();
    expect(screen.getByText('Available today')).toHaveAttribute('data-tone', 'available');
  });

  it('shows the day price with the estimate', () => {
    card();
    expect(screen.getByText('From 150.000 ₫ a day')).toBeInTheDocument();
    expect(screen.getByText('≈ US$6')).toBeInTheDocument();
  });

  it('keeps the 4:3 frame without a photo', () => {
    const { container } = card({ photos: [] });
    expect(container.querySelector('[data-frame="photo"]')).toBeInTheDocument();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });
});
