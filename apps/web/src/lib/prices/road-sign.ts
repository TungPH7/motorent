import {
  deliveryFee,
  MAX_DELIVERY_METERS,
  METERS_PER_KM,
  type DeliveryRule,
} from '@motorent/contracts/delivery-fee';
import { deliveryRuleView } from '~/lib/format/delivery';

/** How many paid kilometres the delivery sign lists. */
const PAID_KILOMETRES = 3;

export type RoadSignLine =
  /** Free within this distance. */
  | { kind: 'upTo'; freeKm: number }
  | { kind: 'km'; km: number; feeVnd: number }
  /** Free however far. */
  | { kind: 'always' };

/**
 * The lines of the delivery road sign: how far delivery is free, then the next kilometres that cost
 * something, each fee by contracts' `deliveryFee`. Empty while the shop has no rule.
 */
export function roadSign(rule: DeliveryRule): RoadSignLine[] {
  const view = deliveryRuleView(rule);
  if (view === null) return [];
  if (view.key === 'deliveryAlwaysFree') return [{ kind: 'always' }];
  const paid: RoadSignLine[] = [];
  const farthest = MAX_DELIVERY_METERS / METERS_PER_KM;
  let km = Math.floor(rule.freeDistanceMeters / METERS_PER_KM) + 1;
  for (; km <= farthest && paid.length < PAID_KILOMETRES; km += 1) {
    const feeVnd = deliveryFee(rule, km * METERS_PER_KM);
    if (feeVnd > 0) paid.push({ kind: 'km', km, feeVnd });
  }
  return view.key === 'delivery' ? [{ kind: 'upTo', freeKm: view.freeKm }, ...paid] : paid;
}
