import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '~/testing/render-with-providers';
import { translateVi } from '~/testing/translate-vi';
import { PricePreview } from './price-preview';

const lead = { dayVnd: 150_000, weekVnd: 900_000, monthVnd: 2_500_000, hourVnd: 30_000 };
const row = (days: number) =>
  screen.getByRole('row', { name: new RegExp(`^${translateVi('fleet.previewDays', { days })} `) });

describe('PricePreview', () => {
  it('prices the sample rentals the way the spec does', () => {
    renderWithProviders(<PricePreview plan={lead} />);
    expect(within(row(1)).getByText('150.000 đ')).toBeInTheDocument();
    expect(within(row(7)).getByText('900.000 đ')).toBeInTheDocument();
    expect(within(row(10)).getByText('1.286.000 đ')).toBeInTheDocument();
    expect(within(row(10)).queryByText(translateVi('fleet.capped'))).toBeNull();
  });

  it('says when the next tier capped the total', () => {
    renderWithProviders(<PricePreview plan={lead} />);
    expect(within(row(20)).getByText('2.500.000 đ')).toBeInTheDocument();
    expect(within(row(20)).getByText(translateVi('fleet.capped'))).toBeInTheDocument();
  });

  it('waits for all four prices', () => {
    renderWithProviders(<PricePreview plan={null} />);
    expect(screen.getByText(translateVi('fleet.previewIncomplete'))).toBeInTheDocument();
    expect(screen.queryByRole('table')).toBeNull();
  });
});
