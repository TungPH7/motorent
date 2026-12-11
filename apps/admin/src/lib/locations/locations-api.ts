import {
  locationListResponseSchema,
  locationSchema,
  type CreateLocationRequest,
  type Location,
  type LocationListResponse,
  type UpdateLocationRequest,
} from '@motorent/contracts/locations';
import { apiFetch } from '~/lib/http/api-client';

/** Locations: the Settings screens edit them, the Fleet screens pick one per vehicle. */
export const locationsApi = {
  list: (): Promise<LocationListResponse> =>
    apiFetch('/locations', { schema: locationListResponseSchema }),
  create: (body: CreateLocationRequest): Promise<Location> =>
    apiFetch('/locations', { method: 'POST', body, schema: locationSchema }),
  update: (id: string, body: UpdateLocationRequest): Promise<Location> =>
    apiFetch(`/locations/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body,
      schema: locationSchema,
    }),
};
