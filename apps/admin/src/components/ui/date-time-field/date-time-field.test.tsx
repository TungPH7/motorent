import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { DateTimeField } from './date-time-field';

describe('DateTimeField', () => {
  it('shows and takes the time of the shop, whatever the device zone', () => {
    const onChange = vi.fn();
    render(<DateTimeField label="Giờ nhận" value="2026-12-20T02:00:00.000Z" onChange={onChange} />);
    const input = screen.getByLabelText('Giờ nhận');
    expect(input).toHaveValue('2026-12-20T09:00');
    fireEvent.change(input, { target: { value: '2026-12-21T10:30' } });
    expect(onChange).toHaveBeenLastCalledWith('2026-12-21T03:30:00.000Z');
  });

  it('is empty without a value, and gives null when emptied', () => {
    const onChange = vi.fn();
    function Harness() {
      const [value, setValue] = useState<string | null>(null);
      return (
        <DateTimeField
          label="Giờ trả"
          value={value}
          onChange={(next) => {
            onChange(next);
            setValue(next);
          }}
        />
      );
    }
    render(<Harness />);
    const input = screen.getByLabelText('Giờ trả');
    expect(input).toHaveValue('');
    fireEvent.change(input, { target: { value: '2026-12-21T10:30' } });
    fireEvent.change(input, { target: { value: '' } });
    expect(onChange).toHaveBeenLastCalledWith(null);
  });
});
