import {
  deliveryEstimateSchema,
  type DeliveryEstimate,
  type DeliveryEstimateRequest,
} from '@motorent/contracts/delivery-estimate';
import { apiFetch } from '~/lib/http/api-client';

export const deliveryApi = {
  /** The road distance from the vehicle's location to the address, kept so a hold can cite it. */
  estimate: (body: DeliveryEstimateRequest): Promise<DeliveryEstimate> =>
    apiFetch('/delivery/estimate', { method: 'POST', body, schema: deliveryEstimateSchema }),
};
