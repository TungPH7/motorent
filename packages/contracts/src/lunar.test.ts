import { describe, expect, it } from 'vitest';
import { LUNAR_MAX_YEAR, LUNAR_MIN_YEAR, midAutumn, vietnameseNewYear } from './lunar.js';

describe('vietnameseNewYear', () => {
  it.each([
    [2024, '2024-02-10'],
    [2025, '2025-01-29'],
    [2026, '2026-02-17'],
    [2027, '2027-02-06'],
    [2028, '2028-01-26'],
    [2029, '2029-02-13'],
    // Vietnam differs from China again: the new moon is 2030-02-02 16:07 UTC = 23:07 in Vietnam.
    [2030, '2030-02-02'],
    // Vietnam differs from China (the 18th) because of the UTC+7 clock.
    [2007, '2007-02-17'],
    [1985, '1985-01-21'],
    // The year before has a leap 11th month, which pushes month 1 one new moon later.
    [2034, '2034-02-19'],
  ])('year %i starts on %s', (year, expected) => {
    expect(vietnameseNewYear(year)).toBe(expected);
  });
});

describe('midAutumn', () => {
  it.each([
    [2024, '2024-09-17'],
    [2025, '2025-10-06'],
    [2026, '2026-09-25'],
    [2027, '2027-09-15'],
    [2028, '2028-10-03'],
    [2029, '2029-09-22'],
    [2030, '2030-09-12'],
    // The new moon falls just before midnight in Vietnam (UTC+7) and after it in China (UTC+8).
    [2034, '2034-09-26'],
  ])('year %i falls on %s', (year, expected) => {
    expect(midAutumn(year)).toBe(expected);
  });
});

describe('year range', () => {
  it('accepts the bounds', () => {
    expect(vietnameseNewYear(LUNAR_MIN_YEAR)).toMatch(/^1800-/);
    expect(midAutumn(LUNAR_MAX_YEAR)).toMatch(/^2199-/);
  });

  it.each([LUNAR_MIN_YEAR - 1, LUNAR_MAX_YEAR + 1, 2026.5, Number.NaN])('rejects %s', (year) => {
    expect(() => vietnameseNewYear(year)).toThrow(RangeError);
    expect(() => midAutumn(year)).toThrow(RangeError);
  });
});
