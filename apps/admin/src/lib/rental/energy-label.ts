import type { VehicleType } from '@motorent/contracts/fleet';

/** "Mức pin" for an electric bike, "Mức xăng" otherwise (and while the model is not known yet). */
export function energyLabelKey(
  type: VehicleType | undefined,
): 'contracts.battery' | 'contracts.fuel' {
  return type === 'ELECTRIC' ? 'contracts.battery' : 'contracts.fuel';
}
