import type { Contract, ContractStatus } from '@motorent/contracts/contracts';
import { useQuery, type QueryClient } from '@tanstack/react-query';
import { CONTRACTS_QUERY_KEY } from '~/lib/contracts/contracts-keys';
import { customerDetailKey } from '~/lib/customers/customers-query';
import { refreshSchedule } from '~/lib/holds/schedule-cache';
import { contractsApi } from '../api/contracts-api';

export const contractDetailKey = (id: string) => [...CONTRACTS_QUERY_KEY, 'detail', id] as const;
const contractListKey = (customerId: string | undefined, status: ContractStatus) =>
  [...CONTRACTS_QUERY_KEY, 'list', status, customerId ?? 'all'] as const;

export function useContract(id: string | undefined) {
  return useQuery({
    queryKey: contractDetailKey(id ?? ''),
    queryFn: () => contractsApi.get(id ?? ''),
    enabled: id !== undefined,
  });
}

export function useContractList(customerId: string | undefined, status: ContractStatus) {
  return useQuery({
    queryKey: contractListKey(customerId, status),
    queryFn: () => contractsApi.list(customerId, status),
  });
}

/**
 * A contract saved: its detail is the answer; the lists, the holds and calendar (a hold may have
 * become this contract) and the guest's rental count are asked again.
 */
export function putContract(client: QueryClient, saved: Contract): void {
  client.setQueryData(contractDetailKey(saved.id), saved);
  void client.invalidateQueries({ queryKey: [...CONTRACTS_QUERY_KEY, 'list'] });
  void client.invalidateQueries({ queryKey: customerDetailKey(saved.customer.id) });
  refreshSchedule(client);
}
