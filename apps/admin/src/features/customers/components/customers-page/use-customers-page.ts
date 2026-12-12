import { useState } from 'react';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { useCustomerSearch } from '~/lib/customers/use-customer-search';
import { errorMessage } from '~/lib/http/error-message';

/** ADM-CUST01: the latest customers, or those matching what was typed. */
export function useCustomersPage() {
  const t = useDynamicTranslations();
  const [q, setQ] = useState('');
  const query = useCustomerSearch(q);
  return {
    q,
    setQ,
    customers: query.data?.data,
    isSearch: query.settledQuery !== '',
    isLoading: query.isPending,
    errorText: query.isError ? errorMessage(t, query.error) : null,
    retry: () => void query.refetch(),
  };
}
