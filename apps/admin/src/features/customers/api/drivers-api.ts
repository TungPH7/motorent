import {
  driverSchema,
  type CreateDriverRequest,
  type Driver,
  type UpdateDriverRequest,
} from '@motorent/contracts/customers';
import { apiFetch } from '~/lib/http/api-client';

export const driversApi = {
  create: (customerId: string, body: CreateDriverRequest): Promise<Driver> =>
    apiFetch(`/customers/${encodeURIComponent(customerId)}/drivers`, {
      method: 'POST',
      body,
      schema: driverSchema,
    }),
  update: (id: string, body: UpdateDriverRequest): Promise<Driver> =>
    apiFetch(`/drivers/${encodeURIComponent(id)}`, { method: 'PUT', body, schema: driverSchema }),
};
