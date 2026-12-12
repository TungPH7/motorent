import { useQuery } from '@tanstack/react-query';
import { settingsApi } from './settings-api';

export const SHOP_SETTINGS_QUERY_KEY = ['settings'] as const;
export const FEE_ITEMS_QUERY_KEY = ['fee-items'] as const;
export const CONTRACT_BOOKS_QUERY_KEY = ['contract-books'] as const;

/** The shop's settings (GET /settings): staff read them too, for opening hours and delivery fees. */
export function useShopSettings() {
  return useQuery({ queryKey: SHOP_SETTINGS_QUERY_KEY, queryFn: settingsApi.get });
}

/** The fee table (GET /fee-items), the same list the owner edits in settings. */
export function useFeeItems() {
  return useQuery({ queryKey: FEE_ITEMS_QUERY_KEY, queryFn: settingsApi.feeItems });
}
