import { describe, expect, it } from 'vitest';
import { parseCssColor } from './css-color';

describe('parseCssColor', () => {
  it('reads hex colours, with or without alpha', () => {
    expect(parseCssColor('#e11d2e')).toEqual([225 / 255, 29 / 255, 46 / 255, 1]);
    expect(parseCssColor(' #FFF ')).toEqual([1, 1, 1, 1]);
    expect(parseCssColor('#00000080')).toEqual([0, 0, 0, 128 / 255]);
    expect(parseCssColor('#f008')).toEqual([1, 0, 0, 136 / 255]);
  });

  it('reads rgb() and rgba(), with commas or spaces', () => {
    expect(parseCssColor('rgba(0, 0, 0, 0.14)')).toEqual([0, 0, 0, 0.14]);
    expect(parseCssColor('rgb(225 29 46 / 0.3)')).toEqual([225 / 255, 29 / 255, 46 / 255, 0.3]);
    expect(parseCssColor('rgb(255, 0, 0)')).toEqual([1, 0, 0, 1]);
    expect(parseCssColor('rgb(100% 0% 0% / 50%)')).toEqual([1, 0, 0, 0.5]);
  });

  it('clamps channels to their range', () => {
    expect(parseCssColor('rgba(300, -4, 0, 2)')).toEqual([1, 0, 0, 1]);
  });

  it('is null for what it cannot read', () => {
    expect(parseCssColor('')).toBeNull();
    expect(parseCssColor('red')).toBeNull();
    expect(parseCssColor('#12345')).toBeNull();
    expect(parseCssColor('rgb(1, 2)')).toBeNull();
    expect(parseCssColor('oklch(0.6 0.2 25)')).toBeNull();
  });
});
