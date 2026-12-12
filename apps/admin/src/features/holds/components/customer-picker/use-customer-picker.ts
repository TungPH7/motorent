import {
  createCustomerRequestSchema,
  type CreateCustomerRequest,
} from '@motorent/contracts/customers';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, type KeyboardEvent } from 'react';
import { useForm } from 'react-hook-form';
import { useToast } from '~/components/ui/toast/use-toast';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { customersApi } from '~/lib/customers/customers-api';
import { putCustomer } from '~/lib/customers/customers-query';
import { EMPTY_CUSTOMER, type CustomerFormValues } from '~/lib/customers/empty-customer';
import { useCustomerSearch } from '~/lib/customers/use-customer-search';
import { applyServerErrors } from '~/lib/forms/apply-server-errors';
import { formResolver } from '~/lib/forms/form-resolver';
import { errorMessage } from '~/lib/http/error-message';
import type { HoldCustomerChoice } from '../../model/hold-form-values';

/** Finds a guest as staff type, or adds one with just a name and a phone. */
export function useCustomerPicker(onPick: (customer: HoldCustomerChoice) => void) {
  const t = useDynamicTranslations();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [q, setQ] = useState('');
  const [adding, setAdding] = useState(false);
  const search = useCustomerSearch(q, { latestWhenEmpty: false });
  const newCustomer = useForm<CustomerFormValues, unknown, CreateCustomerRequest>({
    resolver: formResolver<CustomerFormValues, CreateCustomerRequest>(createCustomerRequestSchema),
    defaultValues: EMPTY_CUSTOMER,
  });
  const mutation = useMutation({ mutationFn: customersApi.create });

  const pick = (customer: HoldCustomerChoice) => {
    setQ('');
    setAdding(false);
    newCustomer.reset();
    onPick({ id: customer.id, fullName: customer.fullName, phone: customer.phone });
  };

  const saveNewCustomer = newCustomer.handleSubmit(async (body) => {
    try {
      const saved = await mutation.mutateAsync(body);
      putCustomer(queryClient, saved);
      pick(saved);
    } catch (error) {
      if (!applyServerErrors(newCustomer, error, t)) toast.show(errorMessage(t, error), 'error');
    }
  });

  /** The new-guest fields sit inside the hold form: Enter saves the guest, not the hold. */
  const onNewCustomerKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    void saveNewCustomer();
  };

  const searched = search.settledQuery !== '';
  return {
    q,
    setQ,
    results: searched ? search.data?.data : undefined,
    noMatch: searched && search.data?.data.length === 0,
    adding,
    startAdding: () => setAdding(true),
    stopAdding: () => {
      setAdding(false);
      newCustomer.reset();
    },
    newCustomer,
    saveNewCustomer: () => void saveNewCustomer(),
    onNewCustomerKeyDown,
    isSaving: mutation.isPending,
    pick,
  };
}
