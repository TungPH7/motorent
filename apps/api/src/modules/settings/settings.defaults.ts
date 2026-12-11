import type { DeliveryRule } from '@motorent/contracts/delivery-fee';

/** The shop settings live in one row with this id. */
export const SHOP_SETTINGS_ID = 1;

/**
 * Delivery rule until the owner changes it (spec §6.3.2): free within 2 km, then 15,000 đ per km.
 * Shop name and contact details start empty: nothing names the shop in code (spec §6.9).
 */
export const DEFAULT_DELIVERY_RULE: DeliveryRule = {
  freeDistanceMeters: 2_000,
  feePerKmVnd: 15_000,
};
