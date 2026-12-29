import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { NumberPlate } from './number-plate';

/** The lines drawn on the plate. */
const drawn = (container: HTMLElement) =>
  [...container.querySelectorAll('svg text')].map((line) => line.textContent);

describe('NumberPlate', () => {
  it('stands on two lines, and reads as one number', () => {
    const { container } = render(
      <NumberPlate plate="43T1-000.01" plateLines={['43-T1', '000.01']} />,
    );
    expect(drawn(container)).toEqual(['43-T1', '000.01']);
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByText('43T1-000.01')).toBeInTheDocument();
  });

  it('gives a series of two letters more room', () => {
    const lengthOf = (plate: string, series: string) => {
      const { container } = render(<NumberPlate plate={plate} plateLines={[series, '000.01']} />);
      return Number(container.querySelector('svg text')?.getAttribute('textLength'));
    };
    expect(lengthOf('43TT1-000.01', '43-TT1')).toBeGreaterThan(lengthOf('43T1-000.01', '43-T1'));
  });

  it('writes a plate of any other shape on one line of the same frame', () => {
    const { container } = render(<NumberPlate plate="43E2E-000.09" plateLines={null} />);
    expect(drawn(container)).toEqual(['43E2E-000.09']);
  });
});
