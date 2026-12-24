import { feeItemListResponseSchema, type FeeItemListResponse } from '@motorent/contracts/fee-items';
import type { MeasurementSettings } from '@motorent/contracts/measurement';
import {
  shopSettingsSchema,
  type ChatSettingsInput,
  type ShopSettings,
  type UpdateShopSettingsRequest,
  type UpdateThemeSettingsRequest,
} from '@motorent/contracts/settings';
import {
  contractBookListSchema,
  contractBookSchema,
  type ContractBook,
  type ContractBookList,
  type CreateContractBookRequest,
  type VoidPaperNumberRequest,
} from '@motorent/contracts/alerts';
import { apiFetch } from '~/lib/http/api-client';

export const settingsApi = {
  /** The printed books of paper contracts (owner): used, skipped and voided numbers. */
  contractBooks: (): Promise<ContractBookList> =>
    apiFetch('/contract-books', { schema: contractBookListSchema }),
  createContractBook: (body: CreateContractBookRequest): Promise<ContractBook> =>
    apiFetch('/contract-books', { method: 'POST', body, schema: contractBookSchema }),
  voidPaperNumber: (bookId: string, body: VoidPaperNumberRequest): Promise<ContractBook> =>
    apiFetch(`/contract-books/${encodeURIComponent(bookId)}/voids`, {
      method: 'POST',
      body,
      schema: contractBookSchema,
    }),
  get: (): Promise<ShopSettings> => apiFetch('/settings', { schema: shopSettingsSchema }),
  update: (body: UpdateShopSettingsRequest): Promise<ShopSettings> =>
    apiFetch('/settings', { method: 'PUT', body, schema: shopSettingsSchema }),
  /** The chat apps and the Google review link (owner), saved apart from the rest. */
  updateChat: (body: ChatSettingsInput): Promise<ShopSettings> =>
    apiFetch('/settings/chat', { method: 'PUT', body, schema: shopSettingsSchema }),
  /** The holiday themes (owner): which are on and when they run, saved apart from the rest. */
  updateThemes: (body: UpdateThemeSettingsRequest): Promise<ShopSettings> =>
    apiFetch('/settings/themes', { method: 'PUT', body, schema: shopSettingsSchema }),
  /** The measurement and search ids (owner): GA4, Google Ads and Naver, saved apart from the rest. */
  updateMeasurement: (body: MeasurementSettings): Promise<ShopSettings> =>
    apiFetch('/settings/measurement', { method: 'PUT', body, schema: shopSettingsSchema }),
  /** The fee table: the owner keeps it, staff charge from it at a return. */
  feeItems: (): Promise<FeeItemListResponse> =>
    apiFetch('/fee-items', { schema: feeItemListResponseSchema }),
};
