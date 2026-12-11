import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '~/testing/render-with-providers';
import { MoneyField } from './money-field';

function Harness({ onChange }: { onChange: (value: number | null) => void }) {
  const [value, setValue] = useState<number | null>(null);
  return (
    <MoneyField
      label="Giá ngày"
      value={value}
      onChange={(next) => {
        setValue(next);
        onChange(next);
      }}
    />
  );
}

describe('MoneyField', () => {
  it('groups the digits as they are typed and reports whole đồng', async () => {
    const onChange = vi.fn();
    renderWithProviders(<Harness onChange={onChange} />);
    const input = screen.getByLabelText('Giá ngày');
    await userEvent.setup().type(input, '150000');
    expect(input).toHaveValue('150.000');
    expect(input).toHaveAttribute('inputmode', 'numeric');
    expect(onChange).toHaveBeenLastCalledWith(150_000);
    expect(screen.getByText('đ')).toBeInTheDocument();
  });

  it('reports null once the field is emptied', async () => {
    const onChange = vi.fn();
    renderWithProviders(<Harness onChange={onChange} />);
    const input = screen.getByLabelText('Giá ngày');
    const user = userEvent.setup();
    await user.type(input, '150000');
    await user.clear(input);
    expect(input).toHaveValue('');
    expect(onChange).toHaveBeenLastCalledWith(null);
  });

  it('takes a pasted amount with its dots and currency sign', () => {
    const onChange = vi.fn();
    renderWithProviders(<Harness onChange={onChange} />);
    const input = screen.getByLabelText('Giá ngày');
    fireEvent.change(input, { target: { value: '-150.000 đ' } });
    expect(onChange).toHaveBeenLastCalledWith(150_000);
    expect(input).toHaveValue('150.000');
  });
});
