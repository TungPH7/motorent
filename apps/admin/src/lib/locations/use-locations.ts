import type { LocationListResponse } from '@motorent/contracts/locations';
import { useQuery } from '@tanstack/react-query';
import { locationsApi } from './locations-api';

export const LOCATIONS_QUERY_KEY = ['locations'] as const;

/** Every location, in use or not, oldest first. */
export function useLocations() {
  return useQuery<LocationListResponse>({
    queryKey: LOCATIONS_QUERY_KEY,
    queryFn: locationsApi.list,
  });
}
