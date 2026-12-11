import { describe, expect, it } from 'vitest';
import { deliveryFee, type DeliveryRule } from './delivery-fee.js';

const rule: DeliveryRule = { freeDistanceMeters: 2_000, feePerKmVnd: 15_000 };

describe('deliveryFee', () => {
  it.each([
    [0, 0],
    [2_000, 0],
    [2_400, 0],
    [2_500, 15_000],
    [3_400, 15_000],
    [3_600, 30_000],
    [12_000, 150_000],
  ])('%i m costs %i đ', (meters, fee) => {
    expect(deliveryFee(rule, meters)).toBe(fee);
  });

  it('follows the settings', () => {
    expect(deliveryFee({ freeDistanceMeters: 0, feePerKmVnd: 10_000 }, 1_500)).toBe(20_000);
  });

  it('rejects a negative or fractional distance', () => {
    expect(() => deliveryFee(rule, -1)).toThrow(RangeError);
    expect(() => deliveryFee(rule, 1.5)).toThrow(RangeError);
  });
});
