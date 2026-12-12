import {
  contractListResponseSchema,
  contractSchema,
  type Contract,
  type ContractListResponse,
  type ContractListStatus,
  type CreateContractRequest,
  type ExtendContractRequest,
  type RecordPaymentRequest,
  type ReturnContractRequest,
  type SwapVehicleRequest,
  type UpdateContractRequest,
} from '@motorent/contracts/contracts';
import { apiFetch } from '~/lib/http/api-client';

/** The lookup filters of the list (§6.10), as the api names them. */
export const CONTRACT_FILTER_KEYS = [
  'customerId',
  'createdById',
  'vehicleId',
  'from',
  'to',
  'q',
] as const;
export type ContractFilterKey = (typeof CONTRACT_FILTER_KEYS)[number];

export type ContractListFilter = { status: ContractListStatus } & Partial<
  Record<ContractFilterKey, string>
>;

const contractPath = (id: string) => `/contracts/${encodeURIComponent(id)}`;

/** Contracts entered from the paper at handover, their later payments and corrections. */
export const contractsApi = {
  /** Contracts by status and the lookup filters; only the filters given are sent. */
  list: (filter: ContractListFilter): Promise<ContractListResponse> => {
    const query = new URLSearchParams({ status: filter.status });
    for (const key of CONTRACT_FILTER_KEYS) {
      const value = filter[key];
      if (value !== undefined && value !== '') query.set(key, value);
    }
    return apiFetch(`/contracts?${query.toString()}`, { schema: contractListResponseSchema });
  },
  get: (id: string): Promise<Contract> => apiFetch(contractPath(id), { schema: contractSchema }),
  create: (body: CreateContractRequest): Promise<Contract> =>
    apiFetch('/contracts', { method: 'POST', body, schema: contractSchema }),
  update: (id: string, body: UpdateContractRequest): Promise<Contract> =>
    apiFetch(contractPath(id), { method: 'PATCH', body, schema: contractSchema }),
  /** A later payment; a negative amount, with its reason, gives money back. */
  recordPayment: (id: string, body: RecordPaymentRequest): Promise<Contract> =>
    apiFetch(`${contractPath(id)}/payments`, { method: 'POST', body, schema: contractSchema }),
  /** An extension addendum; sent again with the same requestId it returns the one saved. */
  extend: (id: string, body: ExtendContractRequest): Promise<Contract> =>
    apiFetch(`${contractPath(id)}/extensions`, { method: 'POST', body, schema: contractSchema }),
  /** A bike swap addendum; sent again with the same requestId it returns the one saved. */
  swap: (id: string, body: SwapVehicleRequest): Promise<Contract> =>
    apiFetch(`${contractPath(id)}/swaps`, { method: 'POST', body, schema: contractSchema }),
  /** The return record; sent again with the same requestId it returns the contract returned. */
  returnContract: (id: string, body: ReturnContractRequest): Promise<Contract> =>
    apiFetch(`${contractPath(id)}/return`, { method: 'POST', body, schema: contractSchema }),
};
