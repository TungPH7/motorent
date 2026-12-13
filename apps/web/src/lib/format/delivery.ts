import { METERS_PER_KM, type DeliveryRule } from '@motorent/contracts/delivery-fee';

export type DeliveryRuleView =
  | { key: 'delivery'; freeKm: number; perKmVnd: number }
  | { key: 'deliveryAlwaysFree' }
  | { key: 'deliveryPaid'; perKmVnd: number };

/**
 * Which sentence explains the shop's delivery rule (contracts' deliveryFee): free within a
 * distance, then a price per km. Null while the rule is unknown (both 0, as before the api answers).
 */
export function deliveryRuleView(rule: DeliveryRule): DeliveryRuleView | null {
  const freeKm = rule.freeDistanceMeters / METERS_PER_KM;
  if (rule.feePerKmVnd === 0) return freeKm > 0 ? { key: 'deliveryAlwaysFree' } : null;
  if (freeKm === 0) return { key: 'deliveryPaid', perKmVnd: rule.feePerKmVnd };
  return { key: 'delivery', freeKm, perKmVnd: rule.feePerKmVnd };
}
