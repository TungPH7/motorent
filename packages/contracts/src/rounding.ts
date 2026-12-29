import { divFloor } from './numbers.js';

// Without zod, so that the public site can price a rental in the browser at no such weight.

/** Rental totals are rounded to the nearest 1,000 đ (spec §6.3.2). */
export const PRICE_ROUNDING_VND = 1_000;

/** `numerator ÷ denominator` rounded half up to 1,000 đ, in integers only (no float drift). */
export function roundToThousand(numerator: number, denominator: number): number {
  const step = denominator * PRICE_ROUNDING_VND;
  return divFloor(2 * numerator + step, 2 * step) * PRICE_ROUNDING_VND;
}
