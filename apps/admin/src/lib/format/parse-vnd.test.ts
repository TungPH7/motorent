import { describe, expect, it } from 'vitest';
import { parseVnd } from './parse-vnd';

describe('parseVnd', () => {
  it.each([
    ['150000', 150_000],
    ['150.000 đ', 150_000],
    ['150,000', 150_000],
    [' 1.500.000đ ', 1_500_000],
  ])('reads %j as %i đồng', (input, expected) => {
    expect(parseVnd(input)).toBe(expected);
  });

  it('is null when nothing was typed', () => {
    expect(parseVnd('')).toBeNull();
    expect(parseVnd('đ')).toBeNull();
  });

  it('never yields a negative or a fraction: signs and marks are dropped', () => {
    expect(parseVnd('-5')).toBe(5);
    expect(parseVnd('12,5')).toBe(125);
  });
});
