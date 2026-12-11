import type { BikeModel, FleetResponse, Vehicle } from '@motorent/contracts/fleet';

export interface FleetGroup {
  model: BikeModel;
  vehicles: Vehicle[];
}

/** Retired ones go last; the api's order (oldest first) holds otherwise. */
function activeFirst<T extends { isActive: boolean }>(items: readonly T[]): T[] {
  return [...items.filter((item) => item.isActive), ...items.filter((item) => !item.isActive)];
}

/** The Fleet screen's layout: each model with its vehicles, what is in use first. */
export function groupFleet(fleet: FleetResponse): FleetGroup[] {
  return activeFirst(fleet.bikeModels).map((model) => ({
    model,
    vehicles: activeFirst(fleet.vehicles.filter((vehicle) => vehicle.bikeModelId === model.id)),
  }));
}
