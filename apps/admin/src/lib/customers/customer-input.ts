import type { CreateCustomerRequest, Customer } from '@motorent/contracts/customers';

/** What a customer is saved with, from a customer read back: to change one field and keep the rest. */
export function customerInputOf(customer: Customer): CreateCustomerRequest {
  return {
    fullName: customer.fullName,
    phone: customer.phone,
    phoneHasWhatsApp: customer.phoneHasWhatsApp,
    nationality: customer.nationality,
    documentType: customer.documentType,
    documentNumber: customer.documentNumber,
    hotel: customer.hotel,
    emergencyContact: customer.emergencyContact,
  };
}
