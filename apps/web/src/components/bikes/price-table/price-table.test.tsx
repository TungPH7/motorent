import { screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { bikeModelFixture } from '~/testing/msw/public-api';
import { renderWithIntl } from '~/testing/render';
import { PriceTable } from './price-table';

vi.mock('~/i18n/navigation', async () =>
  (await import('~/testing/navigation-mock')).navigationMock(),
);

const MODELS = [
  bikeModelFixture(),
  bikeModelFixture({ slug: 'evo', name: 'VinFast Evo', weekVnd: 0, hourVnd: 0 }),
];

describe('PriceTable', () => {
  it("lists every model's plans and deposit", () => {
    renderWithIntl(<PriceTable models={MODELS} locale="en" />);
    const lead = screen.getByRole('row', { name: /Honda Lead/ });
    for (const price of ['₫30,000', '₫150,000', '₫900,000', '₫2,500,000', '₫2,000,000']) {
      expect(within(lead).getByText(price)).toBeInTheDocument();
    }
    expect(screen.getByRole('rowheader', { name: 'VinFast Evo' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Deposit' })).toBeInTheDocument();
  });

  it('marks a plan the shop does not offer, in words for screen readers', () => {
    renderWithIntl(<PriceTable models={MODELS} locale="en" />);
    const evo = screen.getByRole('row', { name: /VinFast Evo/ });
    expect(within(evo).getAllByText('Not offered')).toHaveLength(2);
    expect(evo).not.toHaveTextContent('₫0');
  });

  it('says in words that a model needs no deposit, instead of ₫0', () => {
    renderWithIntl(<PriceTable models={[bikeModelFixture({ depositVnd: 0 })]} locale="en" />);
    const lead = screen.getByRole('row', { name: /Honda Lead/ });
    expect(within(lead).getByText('None')).toBeInTheDocument();
    expect(lead).not.toHaveTextContent(/₫0\b/);
  });

  it('scrolls inside its own frame, reachable by keyboard', () => {
    renderWithIntl(<PriceTable models={MODELS} locale="en" />);
    const frame = screen.getByRole('region', { name: 'Price table' });
    expect(frame).toHaveAttribute('tabindex', '0');
    expect(within(frame).getByRole('table')).toHaveAccessibleName(
      'Rental prices by bike and plan, in Vietnamese dong',
    );
  });
});
