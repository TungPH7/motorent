import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '~/testing/render-with-providers';
import { DateField } from './date-field';

describe('DateField', () => {
  it('is a labelled date input holding YYYY-MM-DD', () => {
    renderWithProviders(<DateField label="Ngày mua" defaultValue="2026-11-02" />);
    const input = screen.getByLabelText('Ngày mua');
    expect(input).toHaveAttribute('type', 'date');
    expect(input).toHaveValue('2026-11-02');
  });
});
