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

describe('parseVnd, pasted and edited', () => {
  it('reads a pasted amount with cents as whole đồng', () => {
    expect(parseVnd('150.000,00 đ')).toBe(150_000);
    expect(parseVnd('150,000.00')).toBe(150_000);
    expect(parseVnd('150000.5')).toBe(150_000);
  });

  it('still reads grouped amounts, and never a negative one', () => {
    expect(parseVnd('1.500.000')).toBe(1_500_000);
    expect(parseVnd('150,000')).toBe(150_000);
    expect(parseVnd('-50.000')).toBe(50_000);
  });

  it('keeps every digit when a digit is deleted from a grouped amount', () => {
    expect(parseVnd('150.00')).toBe(15_000);
    expect(parseVnd('1.500.00')).toBe(150_000);
  });
});
