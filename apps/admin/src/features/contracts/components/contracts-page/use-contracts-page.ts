import type { Contract } from '@motorent/contracts/contracts';
import { useSearchParams } from 'react-router';
import { useFormatter } from 'use-intl';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { useCustomer } from '~/lib/customers/customers-query';
import { SHORT_DATE_TIME } from '~/lib/format/date-time-formats';
import { errorMessage } from '~/lib/http/error-message';
import { useContractList } from '../../model/contracts-query';

/** ADM-RENT01: rentals under way, the next return first; of one guest with `?customerId=`. */
export function useContractsPage() {
  const t = useDynamicTranslations();
  const format = useFormatter();
  const [params] = useSearchParams();
  const customerId = params.get('customerId') ?? undefined;
  const query = useContractList(customerId);
  const customer = useCustomer(customerId);
  return {
    filter:
      customerId === undefined
        ? null
        : {
            text:
              customer.data === undefined
                ? t('holds.filteredByCustomer')
                : t('contracts.forCustomer', { name: customer.data.fullName }),
            clearHref: '/contracts',
          },
    contracts: query.data?.data,
    isLoading: query.isPending,
    errorText: query.isError ? errorMessage(t, query.error) : null,
    retry: () => void query.refetch(),
    timeRange: (contract: Contract) =>
      format.dateTimeRange(
        new Date(contract.pickupAt),
        new Date(contract.returnAt),
        SHORT_DATE_TIME,
      ),
  };
}
