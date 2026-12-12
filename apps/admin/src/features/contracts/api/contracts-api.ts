import {
  contractListResponseSchema,
  contractSchema,
  type Contract,
  type ContractListResponse,
  type ContractStatus,
  type CreateContractRequest,
  type ExtendContractRequest,
  type RecordPaymentRequest,
  type ReturnContractRequest,
  type SwapVehicleRequest,
  type UpdateContractRequest,
} from '@motorent/contracts/contracts';
import { apiFetch } from '~/lib/http/api-client';

const contractPath = (id: string) => `/contracts/${encodeURIComponent(id)}`;

/** Contracts entered from the paper at handover, their later payments and corrections. */
export const contractsApi = {
  /** Rentals under way, or returned ones; of one guest when `customerId` is given. */
  list: (
    customerId: string | undefined,
    status: ContractStatus = 'ACTIVE',
  ): Promise<ContractListResponse> =>
    apiFetch(
      `/contracts?${new URLSearchParams({
        status,
        ...(customerId === undefined ? {} : { customerId }),
      }).toString()}`,
      { schema: contractListResponseSchema },
    ),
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
