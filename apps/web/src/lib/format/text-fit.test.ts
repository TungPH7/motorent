import { describe, expect, it } from 'vitest';
import { fittedSize, fittedSpacedSize, heavyCapitalsEm } from './text-fit';

describe('fittedSize', () => {
  const FIT = { size: 12, units: 6 };

  it('keeps the size for a line that fits', () => {
    expect(fittedSize('DEC 20', FIT)).toBe(12);
    expect(fittedSize('', FIT)).toBe(12);
  });

  it('sets a longer line smaller, in proportion', () => {
    expect(fittedSize('20 THG 12', FIT)).toBe(8);
    // A Chinese, Japanese or Korean letter takes one and a half.
    expect(fittedSize('12月20日', FIT)).toBeCloseTo((12 * 6) / 7);
  });
});

describe('heavyCapitalsEm', () => {
  it('is about as wide as the browser draws the line', () => {
    // Measured in Chromium at weight 900, kerning included.
    expect(heavyCapitalsEm('NOT ACCEPTED')).toBeCloseTo(7.73, 0);
    expect(heavyCapitalsEm('KHÔNG CHẤP NHẬN')).toBeCloseTo(10.23, 0);
    expect(heavyCapitalsEm('使用不可')).toBe(4);
  });

  it('counts a letter with its accents as the letter', () => {
    expect(heavyCapitalsEm('ẤĐÉ')).toBeCloseTo(heavyCapitalsEm('AĐE'));
    expect(heavyCapitalsEm('인정')).toBe(2);
  });
});

describe('fittedSpacedSize', () => {
  const FIT = { size: 20, units: 9, spacing: 1.5, width: 118 };

  it('keeps the size of the fit where the line has room', () => {
    expect(fittedSpacedSize('使用不可', FIT)).toBe(20);
    expect(fittedSpacedSize('', FIT)).toBe(20);
  });

  it('counts the letter spacing, which does not shrink with the letters', () => {
    const size = fittedSpacedSize('NOT ACCEPTED', FIT);
    expect(size).toBe(13);
    expect(heavyCapitalsEm('NOT ACCEPTED') * size + 11 * FIT.spacing).toBeLessThanOrEqual(118);
    expect(fittedSpacedSize('NOT ACCEPTED', { ...FIT, spacing: 0 })).toBeGreaterThan(size);
  });
});
