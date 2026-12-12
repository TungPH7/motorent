import {
  customerDetailSchema,
  customerListResponseSchema,
  customerSchema,
  type CreateCustomerRequest,
  type Customer,
  type CustomerDetail,
  type CustomerListResponse,
  type UpdateCustomerRequest,
} from '@motorent/contracts/customers';
import { apiFetch } from '~/lib/http/api-client';

/** Customers: their own screens edit them, the hold form searches and adds them. */
export const customersApi = {
  list: (q: string): Promise<CustomerListResponse> =>
    apiFetch(`/customers?${new URLSearchParams({ q }).toString()}`, {
      schema: customerListResponseSchema,
    }),
  get: (id: string): Promise<CustomerDetail> =>
    apiFetch(`/customers/${encodeURIComponent(id)}`, { schema: customerDetailSchema }),
  create: (body: CreateCustomerRequest): Promise<Customer> =>
    apiFetch('/customers', { method: 'POST', body, schema: customerSchema }),
  update: (id: string, body: UpdateCustomerRequest): Promise<Customer> =>
    apiFetch(`/customers/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body,
      schema: customerSchema,
    }),
};
