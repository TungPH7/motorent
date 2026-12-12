import { assertWholeNumber, divFloor } from './numbers.js';

/** Delivery pricing set by the owner in A2 (spec §6.3.2). */
export interface DeliveryRule {
  freeDistanceMeters: number;
  feePerKmVnd: number;
}

export const METERS_PER_KM = 1_000;
/** Farther than this is a typo, not a delivery. */
export const MAX_DELIVERY_METERS = 500_000;

/**
 * Free within `freeDistanceMeters`; beyond it, `feePerKmVnd` per km of the extra distance, with a
 * remainder from 500 m counted as a whole km: fee = perKm × roundHalfUp(extra ÷ 1 km).
 */
export function deliveryFee(rule: DeliveryRule, distanceMeters: number): number {
  assertWholeNumber('distanceMeters', distanceMeters, MAX_DELIVERY_METERS);
  const extra = distanceMeters - rule.freeDistanceMeters;
  if (extra <= 0) return 0;
  return divFloor(2 * extra + METERS_PER_KM, 2 * METERS_PER_KM) * rule.feePerKmVnd;
}
