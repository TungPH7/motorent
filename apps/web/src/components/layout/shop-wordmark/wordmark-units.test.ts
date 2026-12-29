import { describe, expect, it } from 'vitest';
import { wordmarkUnits } from './wordmark-units';

describe('wordmarkUnits', () => {
  it('counts a short name as it is, on one line', () => {
    expect(wordmarkUnits('Motorent')).toBe(8);
    expect(wordmarkUnits('')).toBe(0);
  });

  it('counts a Korean or Chinese letter as one and a half', () => {
    expect(wordmarkUnits('다낭')).toBe(3);
  });

  it('breaks a long name into its two most even lines and counts the longer one', () => {
    // "TIỆM CHO THUÊ XE" / "MÁY ĐÀ NẴNG 9"
    expect(wordmarkUnits('Tiệm Cho Thuê Xe Máy Đà Nẵng 9')).toBe(16);
  });

  it('keeps a long name without a space on one line', () => {
    expect(wordmarkUnits('MotorbikeRentalDaNang')).toBe(21);
  });

  it('breaks sooner where a line is shorter', () => {
    expect(wordmarkUnits('Air Blade 125', 7)).toBe(9);
    expect(wordmarkUnits('Sirius', 7)).toBe(6);
  });
});
