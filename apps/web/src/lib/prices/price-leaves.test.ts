import type { RatePlan } from '@motorent/contracts/pricing';
import { describe, expect, it } from 'vitest';
import { leafCount, leaves, LEAVES_MIN } from './price-leaves';

const evo: RatePlan = { dayVnd: 150_000, weekVnd: 900_000, monthVnd: 2_500_000, hourVnd: 30_000 };
const dear: RatePlan = { ...evo, monthVnd: 12_000_000 };

describe('leafCount', () => {
  it('is 7 for the usual prices', () => {
    expect(LEAVES_MIN).toBe(7);
    expect(leafCount([evo])).toBe(7);
    expect(leafCount([])).toBe(7);
  });

  it('gives every row an eighth leaf when one model needs it at 90 days', () => {
    expect(leafCount([evo, dear])).toBe(8);
  });

  it('counts the days a model without a month price can still be rented for', () => {
    expect(leafCount([{ ...evo, weekVnd: 2_500_000, monthVnd: 0 }])).toBe(8);
  });

  it('leaves out sums a model does not offer', () => {
    expect(leafCount([{ dayVnd: 0, weekVnd: 0, monthVnd: 0, hourVnd: 0 }])).toBe(7);
  });
});

describe('leaves', () => {
  it('puts one digit on a leaf, to the right, with blank leaves before', () => {
    expect(leaves(600_000, 7)).toEqual(['', '6', '0', '0', '0', '0', '0']);
    expect(leaves(7_500_000, 8)).toEqual(['', '7', '5', '0', '0', '0', '0', '0']);
    expect(leaves(36_000_000, 8)).toEqual(['3', '6', '0', '0', '0', '0', '0', '0']);
  });
});
