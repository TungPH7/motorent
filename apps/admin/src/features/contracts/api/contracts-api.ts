import {
  contractListResponseSchema,
  contractSchema,
  type Contract,
  type ContractListResponse,
  type CreateContractRequest,
  type RecordPaymentRequest,
  type UpdateContractRequest,
} from '@motorent/contracts/contracts';
import { apiFetch } from '~/lib/http/api-client';

const contractPath = (id: string) => `/contracts/${encodeURIComponent(id)}`;

/** Contracts entered from the paper at handover, their later payments and corrections. */
export const contractsApi = {
  list: (customerId: string | undefined): Promise<ContractListResponse> =>
    apiFetch(
      customerId === undefined
        ? '/contracts'
        : `/contracts?${new URLSearchParams({ customerId }).toString()}`,
      { schema: contractListResponseSchema },
    ),
  get: (id: string): Promise<Contract> => apiFetch(contractPath(id), { schema: contractSchema }),
  create: (body: CreateContractRequest): Promise<Contract> =>
    apiFetch('/contracts', { method: 'POST', body, schema: contractSchema }),
  update: (id: string, body: UpdateContractRequest): Promise<Contract> =>
    apiFetch(contractPath(id), { method: 'PATCH', body, schema: contractSchema }),
  recordPayment: (id: string, body: RecordPaymentRequest): Promise<Contract> =>
    apiFetch(`${contractPath(id)}/payments`, { method: 'POST', body, schema: contractSchema }),
};
