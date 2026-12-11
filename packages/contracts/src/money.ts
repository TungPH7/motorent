import { z } from 'zod';
import { divFloor } from './numbers.js';

/** Phase 1 keeps books in whole Vietnamese đồng (spec §6.3.2). */
export const MAX_VND = 1_000_000_000;
/** Rental totals are rounded to the nearest 1,000 đ (spec §6.3.2). */
export const PRICE_ROUNDING_VND = 1_000;

export const vndSchema = z.int().min(0).max(MAX_VND);

/** `numerator ÷ denominator` rounded half up to 1,000 đ, in integers only (no float drift). */
export function roundToThousand(numerator: number, denominator: number): number {
  const step = denominator * PRICE_ROUNDING_VND;
  return divFloor(2 * numerator + step, 2 * step) * PRICE_ROUNDING_VND;
}
