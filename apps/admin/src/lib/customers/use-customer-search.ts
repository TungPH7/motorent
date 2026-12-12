import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { SEARCH_DEBOUNCE_MS } from '~/config/app-config';
import { useDebouncedValue } from '~/lib/query/use-debounced-value';
import { customersApi } from './customers-api';
import { customerSearchKey } from './customers-query';

/**
 * Customers matching `q` (name, phone or document), asked once the typing stops. With nothing
 * typed it lists the latest customers, unless `latestWhenEmpty` is false.
 */
export function useCustomerSearch(q: string, { latestWhenEmpty = true } = {}) {
  const settled = useDebouncedValue(q.trim(), SEARCH_DEBOUNCE_MS);
  const query = useQuery({
    queryKey: customerSearchKey(settled),
    queryFn: () => customersApi.list(settled),
    placeholderData: keepPreviousData,
    enabled: latestWhenEmpty || settled !== '',
  });
  return { ...query, settledQuery: settled };
}
