import {
  feeItemListResponseSchema,
  feeItemSchema,
  type CreateFeeItemRequest,
  type FeeItem,
  type FeeItemListResponse,
  type UpdateFeeItemRequest,
} from '@motorent/contracts/fee-items';
import { apiFetch } from '~/lib/http/api-client';

export const feeItemsApi = {
  list: (): Promise<FeeItemListResponse> =>
    apiFetch('/fee-items', { schema: feeItemListResponseSchema }),
  create: (body: CreateFeeItemRequest): Promise<FeeItem> =>
    apiFetch('/fee-items', { method: 'POST', body, schema: feeItemSchema }),
  update: (id: string, body: UpdateFeeItemRequest): Promise<FeeItem> =>
    apiFetch(`/fee-items/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body,
      schema: feeItemSchema,
    }),
};
