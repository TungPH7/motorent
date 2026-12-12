import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { SliderField } from './slider-field';

const MARKS: Record<number, string> = { 0: 'Hết', 25: '¼', 50: '½', 75: '¾', 100: 'Đầy' };

function Fuel() {
  const [value, setValue] = useState(50);
  return (
    <SliderField
      label="Mức xăng"
      value={value}
      onChange={setValue}
      min={0}
      max={100}
      step={25}
      valueText={MARKS[value] ?? ''}
    />
  );
}

describe('SliderField', () => {
  it('says the level as the paper marks it, and follows the slider', () => {
    render(<Fuel />);
    const slider = screen.getByRole('slider', { name: 'Mức xăng' });
    expect(slider).toHaveAttribute('aria-valuetext', '½');
    fireEvent.change(slider, { target: { value: '75' } });
    expect(slider).toHaveAttribute('aria-valuetext', '¾');
    expect(screen.getByText('¾', { selector: 'output' })).toBeInTheDocument();
  });
});
