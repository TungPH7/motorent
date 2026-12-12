import type { Hold, HoldStatus } from '@motorent/contracts/holds';
import { useQuery, type QueryClient } from '@tanstack/react-query';
import { HOLDS_QUERY_KEY, refreshSchedule } from '~/lib/holds/schedule-cache';
import { holdsApi } from '~/lib/holds/holds-api';

const holdListKey = (status: HoldStatus, customerId: string | undefined) =>
  [...HOLDS_QUERY_KEY, 'list', status, customerId ?? null] as const;
const holdDetailKey = (id: string) => [...HOLDS_QUERY_KEY, 'detail', id] as const;

export function useHoldList(status: HoldStatus, customerId: string | undefined) {
  return useQuery({
    queryKey: holdListKey(status, customerId),
    queryFn: () => holdsApi.list({ status, customerId }),
  });
}

export function useHold(id: string | undefined) {
  return useQuery({
    queryKey: holdDetailKey(id ?? ''),
    queryFn: () => holdsApi.get(id ?? ''),
    enabled: id !== undefined,
  });
}

/** A hold saved or cancelled: its detail is the answer, every list and the calendar ask again. */
export function putHold(client: QueryClient, saved: Hold): void {
  client.setQueryData(holdDetailKey(saved.id), saved);
  refreshSchedule(client);
}
