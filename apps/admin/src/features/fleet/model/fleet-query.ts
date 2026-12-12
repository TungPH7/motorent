import type { BikeModel, FleetResponse, Vehicle } from '@motorent/contracts/fleet';
import { useQuery, type QueryClient } from '@tanstack/react-query';
import { fleetApi } from '../api/fleet-api';

export const FLEET_QUERY_KEY = ['fleet'] as const;

/** Every bike model and every vehicle, in use or not (GET /fleet). */
export function useFleet() {
  return useQuery<FleetResponse>({ queryKey: FLEET_QUERY_KEY, queryFn: fleetApi.fleet });
}

function put<T extends { id: string }>(list: T[], saved: T): T[] {
  return list.some((item) => item.id === saved.id)
    ? list.map((item) => (item.id === saved.id ? saved : item))
    : [...list, saved];
}

/** Puts a saved model in the cached fleet, replacing its old copy or adding it at the end. */
export function putBikeModel(client: QueryClient, saved: BikeModel): void {
  client.setQueryData<FleetResponse>(FLEET_QUERY_KEY, (old) =>
    old ? { ...old, bikeModels: put(old.bikeModels, saved) } : old,
  );
}

/** Puts a saved vehicle in the cached fleet, replacing its old copy or adding it at the end. */
export function putVehicle(client: QueryClient, saved: Vehicle): void {
  client.setQueryData<FleetResponse>(FLEET_QUERY_KEY, (old) =>
    old ? { ...old, vehicles: put(old.vehicles, saved) } : old,
  );
}
