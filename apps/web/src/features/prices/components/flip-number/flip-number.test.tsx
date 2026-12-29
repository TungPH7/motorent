import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FlipNumber } from './flip-number';

const leaves = (container: HTMLElement) => [
  ...container.querySelectorAll<HTMLElement>('[data-leaf]'),
];
const digits = (text: string) => [...text].map((digit) => (digit === ' ' ? '' : digit));

describe('FlipNumber', () => {
  it('shows one digit on a leaf and hides the leaves from screen readers', () => {
    const { container } = render(<FlipNumber digits={digits(' 600000')} grouped />);
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
    expect(leaves(container).map((leaf) => leaf.textContent)).toEqual(digits(' 600000'));
  });

  it('puts a dot before each three digits, unseen before a blank', () => {
    const { container } = render(<FlipNumber digits={digits('  90000')} grouped />);
    const dots = [...container.querySelectorAll('[data-dot]')];
    expect(dots.map((dot) => dot.getAttribute('data-dot'))).toEqual(['blank', 'shown']);
    expect(dots[1]?.previousElementSibling).toBe(leaves(container)[3]);
  });

  it('turns only the leaves that change, the rightmost first', () => {
    const { container } = render(
      <FlipNumber digits={digits(' 750000')} from={digits(' 600000')} turn={1} grouped />,
    );
    const turning = leaves(container).map((leaf) => leaf.querySelector('[data-flap]'));
    expect(turning.map((flap) => flap !== null)).toEqual([
      false,
      true,
      true,
      false,
      false,
      false,
      false,
    ]);
    const order = turning.flatMap((flap) => flap?.getAttribute('style') ?? []);
    expect(order).toEqual(['--flip-order: 1;', '--flip-order: 0;']);
  });

  it('starts over from the last number when it turns again, and lies on the newest', () => {
    const { container, rerender } = render(
      <FlipNumber digits={['', '5']} from={['', '4']} turn={1} />,
    );
    const first = container.querySelector('[data-flap]');
    rerender(<FlipNumber digits={['', '6']} from={['', '5']} turn={2} />);
    const flap = container.querySelector('[data-flap]');
    expect(flap).not.toBe(first);
    expect(flap?.textContent).toBe('556');
    // Under the flap lies the leaf the turn ends on: the flap and the old half vanish.
    expect(leaves(container)[1]?.firstElementChild).toHaveTextContent('6');
  });

  it('stands still when nothing changes', () => {
    const { container } = render(<FlipNumber digits={['', '4']} from={['', '4']} turn={3} />);
    expect(container.querySelector('[data-flap]')).toBeNull();
  });
});
