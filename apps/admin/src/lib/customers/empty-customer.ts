import type { CreateCustomerRequest } from '@motorent/contracts/customers';

/** What a customer form edits: the request itself. */
export type CustomerFormValues = CreateCustomerRequest;

/** A guest the shop knows nothing about yet: the customer screen and the hold form start here. */
export const EMPTY_CUSTOMER: CustomerFormValues = {
  fullName: '',
  phone: '',
  phoneHasWhatsApp: false,
  nationality: null,
  documentType: null,
  documentNumber: null,
  hotel: '',
  emergencyContact: '',
};
