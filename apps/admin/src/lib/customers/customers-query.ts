import type { Customer, CustomerDetail } from '@motorent/contracts/customers';
import { useQuery, type QueryClient } from '@tanstack/react-query';
import { customersApi } from './customers-api';

/** Everything cached about customers: searches and details. */
export const CUSTOMERS_QUERY_KEY = ['customers'] as const;
export const customerSearchKey = (q: string) => [...CUSTOMERS_QUERY_KEY, 'search', q] as const;
export const customerDetailKey = (id: string) => [...CUSTOMERS_QUERY_KEY, 'detail', id] as const;

export function useCustomer(id: string | undefined) {
  return useQuery({
    queryKey: customerDetailKey(id ?? ''),
    queryFn: () => customersApi.get(id ?? ''),
    enabled: id !== undefined,
  });
}

/** A saved customer: its detail keeps the drivers and rental count, every search is asked again. */
export function putCustomer(client: QueryClient, saved: Customer): void {
  client.setQueryData<CustomerDetail>(customerDetailKey(saved.id), (old) => ({
    ...saved,
    drivers: old?.drivers ?? [],
    rentalCount: old?.rentalCount ?? 0,
  }));
  void client.invalidateQueries({ queryKey: [...CUSTOMERS_QUERY_KEY, 'search'] });
}
