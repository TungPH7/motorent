import {
  bikeModelSchema,
  fleetResponseSchema,
  vehicleSchema,
  type BikeModel,
  type CreateBikeModelRequest,
  type CreateVehicleRequest,
  type FleetResponse,
  type TechnicalStatus,
  type UpdateBikeModelRequest,
  type UpdateVehicleRequest,
  type Vehicle,
} from '@motorent/contracts/fleet';
import { apiFetch } from '~/lib/http/api-client';

const byId = (path: string, id: string) => `${path}/${encodeURIComponent(id)}`;

export const fleetApi = {
  fleet: (): Promise<FleetResponse> => apiFetch('/fleet', { schema: fleetResponseSchema }),
  createModel: (body: CreateBikeModelRequest): Promise<BikeModel> =>
    apiFetch('/bike-models', { method: 'POST', body, schema: bikeModelSchema }),
  updateModel: (id: string, body: UpdateBikeModelRequest): Promise<BikeModel> =>
    apiFetch(byId('/bike-models', id), { method: 'PATCH', body, schema: bikeModelSchema }),
  createVehicle: (body: CreateVehicleRequest): Promise<Vehicle> =>
    apiFetch('/vehicles', { method: 'POST', body, schema: vehicleSchema }),
  updateVehicle: (id: string, body: UpdateVehicleRequest): Promise<Vehicle> =>
    apiFetch(byId('/vehicles', id), { method: 'PATCH', body, schema: vehicleSchema }),
  setTechnicalStatus: (id: string, technicalStatus: TechnicalStatus): Promise<Vehicle> =>
    apiFetch(`${byId('/vehicles', id)}/technical-status`, {
      method: 'PATCH',
      body: { technicalStatus },
      schema: vehicleSchema,
    }),
};
