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
};
