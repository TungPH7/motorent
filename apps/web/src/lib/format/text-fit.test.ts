import { describe, expect, it } from 'vitest';
import { fittedSize } from './text-fit';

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
