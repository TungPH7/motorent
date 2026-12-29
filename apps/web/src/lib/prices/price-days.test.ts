import type { RatePlan } from '@motorent/contracts/pricing';
import { describe, expect, it } from 'vitest';
import {
  clampDays,
  PRICE_DAY_PRESETS,
  PRICE_DAYS_MAX,
  PRICE_DAYS_MIN,
  PRICE_DAYS_START,
  totalForDays,
} from './price-days';

const evo: RatePlan = { dayVnd: 150_000, weekVnd: 900_000, monthVnd: 2_500_000, hourVnd: 30_000 };

describe('totalForDays', () => {
  it('is the price contracts charge for that many whole days', () => {
    expect([4, 7, 45, 90].map((days) => totalForDays(evo, days))).toEqual([
      600_000, 900_000, 3_750_000, 7_500_000,
    ]);
  });

  it('is null when the plan those days are charged at is not offered', () => {
    expect(totalForDays({ ...evo, dayVnd: 0 }, 4)).toBeNull();
    expect(totalForDays({ ...evo, weekVnd: 0 }, 10)).toBeNull();
    expect(totalForDays({ ...evo, weekVnd: 0, monthVnd: 0 }, 45)).toBeNull();
    expect(totalForDays({ ...evo, dayVnd: 0 }, 45)).toBe(3_750_000);
  });

  it('is not capped by a longer plan that is not offered', () => {
    expect(totalForDays({ ...evo, weekVnd: 0 }, 4)).toBe(600_000);
    expect(totalForDays({ ...evo, weekVnd: 0, monthVnd: 0 }, 6)).toBe(900_000);
    expect(totalForDays({ ...evo, monthVnd: 0, weekVnd: 0 }, 1)).toBe(150_000);
    expect(totalForDays({ ...evo, monthVnd: 0 }, 29)).toBe(3_729_000);
  });

  it('is still capped by the longer plans that are offered', () => {
    expect(totalForDays({ ...evo, weekVnd: 0, monthVnd: 700_000 }, 6)).toBe(700_000);
  });
});

describe('clampDays', () => {
  it('keeps the days a whole number between the least and the most', () => {
    expect([-3, 0, 1, 4.9, 90, 91, Infinity].map(clampDays)).toEqual([1, 1, 1, 4, 90, 90, 90]);
  });

  it('starts over when it is not a number', () => {
    expect(clampDays(Number.NaN)).toBe(PRICE_DAYS_START);
  });

  it('has presets inside the range', () => {
    expect([PRICE_DAYS_MIN, PRICE_DAYS_START, PRICE_DAYS_MAX]).toEqual([1, 4, 90]);
    expect(PRICE_DAY_PRESETS).toEqual([1, 3, 7, 14, 30]);
  });
});
