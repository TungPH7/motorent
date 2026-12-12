import {
  holdCheckResponseSchema,
  holdListResponseSchema,
  holdSchema,
  type CancelHoldRequest,
  type CreateHoldRequest,
  type Hold,
  type HoldCheckRequest,
  type HoldCheckResponse,
  type HoldListResponse,
  type HoldStatus,
  type UpdateHoldRequest,
} from '@motorent/contracts/holds';
import { apiFetch } from '~/lib/http/api-client';

const byId = (id: string) => `/holds/${encodeURIComponent(id)}`;

export interface HoldListFilter {
  status: HoldStatus;
  customerId: string | undefined;
}

export const holdsApi = {
  list: ({ status, customerId }: HoldListFilter): Promise<HoldListResponse> => {
    const query = new URLSearchParams({ status });
    if (customerId !== undefined) query.set('customerId', customerId);
    return apiFetch(`/holds?${query.toString()}`, { schema: holdListResponseSchema });
  },
  get: (id: string): Promise<Hold> => apiFetch(byId(id), { schema: holdSchema }),
  check: (body: HoldCheckRequest): Promise<HoldCheckResponse> =>
    apiFetch('/holds/check', { method: 'POST', body, schema: holdCheckResponseSchema }),
  create: (body: CreateHoldRequest): Promise<Hold> =>
    apiFetch('/holds', { method: 'POST', body, schema: holdSchema }),
  update: (id: string, body: UpdateHoldRequest): Promise<Hold> =>
    apiFetch(byId(id), { method: 'PATCH', body, schema: holdSchema }),
  cancel: (id: string, body: CancelHoldRequest): Promise<Hold> =>
    apiFetch(`${byId(id)}/cancel`, { method: 'POST', body, schema: holdSchema }),
};
