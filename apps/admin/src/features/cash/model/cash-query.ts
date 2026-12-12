import { useQuery, type QueryClient } from '@tanstack/react-query';
import { cashApi } from '../api/cash-api';

export const CASH_QUERY_KEY = ['cash'] as const;
const CURRENT_KEY = [...CASH_QUERY_KEY, 'current'] as const;
const HELD_KEY = [...CASH_QUERY_KEY, 'held'] as const;
const CLOSINGS_KEY = [...CASH_QUERY_KEY, 'closings'] as const;

/** One's own drawer (no id), or the one the owner picked. */
export function useCashPeriod(userId: string | undefined) {
  return useQuery({
    queryKey: [...CURRENT_KEY, userId ?? 'mine'],
    queryFn: () => cashApi.current(userId),
  });
}

export function useDepositsHeld() {
  return useQuery({ queryKey: HELD_KEY, queryFn: cashApi.depositsHeld });
}

export function useCashClosings() {
  return useQuery({ queryKey: CLOSINGS_KEY, queryFn: cashApi.list });
}

/** A closing saved or confirmed: the drawer and the list are read again. */
export function refreshCash(queryClient: QueryClient): Promise<void> {
  return queryClient.invalidateQueries({ queryKey: CASH_QUERY_KEY });
}
