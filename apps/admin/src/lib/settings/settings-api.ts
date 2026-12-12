import { feeItemListResponseSchema, type FeeItemListResponse } from '@motorent/contracts/fee-items';
import {
  shopSettingsSchema,
  type ShopSettings,
  type UpdateShopSettingsRequest,
} from '@motorent/contracts/settings';
import { apiFetch } from '~/lib/http/api-client';

export const settingsApi = {
  get: (): Promise<ShopSettings> => apiFetch('/settings', { schema: shopSettingsSchema }),
  update: (body: UpdateShopSettingsRequest): Promise<ShopSettings> =>
    apiFetch('/settings', { method: 'PUT', body, schema: shopSettingsSchema }),
  /** The fee table: the owner keeps it, staff charge from it at a return. */
  feeItems: (): Promise<FeeItemListResponse> =>
    apiFetch('/fee-items', { schema: feeItemListResponseSchema }),
};
