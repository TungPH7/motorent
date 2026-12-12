import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '~/testing/render-with-providers';
import { NumberField } from './number-field';

function Harness({
  initial,
  onChange,
}: {
  initial: number | null;
  onChange: (value: number | null) => void;
}) {
  const [value, setValue] = useState(initial);
  return (
    <>
      <NumberField
        label="Miễn phí trong"
        unit="km"
        fractionDigits={1}
        value={value}
        onChange={(next) => {
          setValue(next);
          onChange(next);
        }}
      />
      <button type="button" onClick={() => setValue(5)}>
        reset
      </button>
    </>
  );
}

describe('NumberField', () => {
  it('takes one decimal with either mark and shows the local one', async () => {
    const onChange = vi.fn();
    renderWithProviders(<Harness initial={null} onChange={onChange} />);
    const input = screen.getByLabelText('Miễn phí trong');
    const user = userEvent.setup();
    await user.type(input, '3.4');
    expect(onChange).toHaveBeenLastCalledWith(3.4);
    expect(input).toHaveValue('3,4');
    expect(input).toHaveAttribute('inputmode', 'decimal');
  });

  it('shows a value set from outside, such as a form reset', async () => {
    renderWithProviders(<Harness initial={2} onChange={vi.fn()} />);
    const input = screen.getByLabelText('Miễn phí trong');
    expect(input).toHaveValue('2');
    await userEvent.setup().click(screen.getByRole('button', { name: 'reset' }));
    expect(input).toHaveValue('5');
  });
});
