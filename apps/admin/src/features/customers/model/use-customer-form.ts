import {
  createCustomerRequestSchema,
  type CreateCustomerRequest,
  type Customer,
} from '@motorent/contracts/customers';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import { useForm, type UseFormReturn } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { useToast } from '~/components/ui/toast/use-toast';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { customersApi } from '~/lib/customers/customers-api';
import { putCustomer } from '~/lib/customers/customers-query';
import { applyServerErrors } from '~/lib/forms/apply-server-errors';
import { formResolver } from '~/lib/forms/form-resolver';
import { errorMessage } from '~/lib/http/error-message';

export type CustomerFormValues = CreateCustomerRequest;
export type CustomerForm = UseFormReturn<CustomerFormValues, unknown, CreateCustomerRequest>;

/** A guest the shop knows nothing about yet. */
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

/** The fields the form edits; a detail also carries drivers, which have their own card. */
function toFormValues(customer: Customer): CustomerFormValues {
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

/** ADM-CUST02: adds a customer (then opens them, to add drivers) or replaces one. */
export function useCustomerForm(customer: Customer | undefined) {
  const t = useDynamicTranslations();
  const toast = useToast();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const values = useMemo(() => (customer ? toFormValues(customer) : EMPTY_CUSTOMER), [customer]);
  const form: CustomerForm = useForm({
    resolver: formResolver<CustomerFormValues, CreateCustomerRequest>(createCustomerRequestSchema),
    values,
    resetOptions: { keepDirtyValues: true },
  });
  const mutation = useMutation({
    mutationFn: (body: CreateCustomerRequest) =>
      customer ? customersApi.update(customer.id, body) : customersApi.create(body),
  });

  const onSubmit = form.handleSubmit(async (body) => {
    try {
      const saved = await mutation.mutateAsync(body);
      putCustomer(queryClient, saved);
      toast.show(t('customers.saved', { name: saved.fullName }), 'info');
      if (!customer) await navigate(`/customers/${saved.id}`, { replace: true });
    } catch (error) {
      if (!applyServerErrors(form, error, t)) toast.show(errorMessage(t, error), 'error');
    }
  });

  return { form, onSubmit, isSubmitting: mutation.isPending };
}
