import type { Contract, ContractStatus } from '@motorent/contracts/contracts';
import { useSearchParams } from 'react-router';
import { useFormatter } from 'use-intl';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { useCustomer } from '~/lib/customers/customers-query';
import { SHORT_DATE_TIME } from '~/lib/format/date-time-formats';
import { errorMessage } from '~/lib/http/error-message';
import { useContractList } from '../../model/contracts-query';

/** The tabs of the list: rentals under way, and those returned. */
export const CONTRACT_TABS = ['ACTIVE', 'RETURNED'] as const satisfies readonly ContractStatus[];
export type ContractTab = (typeof CONTRACT_TABS)[number];

function listHref(tab: ContractTab, customerId: string | undefined): string {
  const query = new URLSearchParams();
  if (tab !== 'ACTIVE') query.set('status', tab);
  if (customerId !== undefined) query.set('customerId', customerId);
  const search = query.toString();
  return search === '' ? '/contracts' : `/contracts?${search}`;
}

/**
 * ADM-RENT01: rentals under way, the next return first; or returned ones, the latest first. Of one
 * guest with `?customerId=`.
 */
export function useContractsPage() {
  const t = useDynamicTranslations();
  const format = useFormatter();
  const [params] = useSearchParams();
  const customerId = params.get('customerId') ?? undefined;
  const tab: ContractTab = params.get('status') === 'RETURNED' ? 'RETURNED' : 'ACTIVE';
  const query = useContractList(customerId, tab);
  const customer = useCustomer(customerId);
  return {
    tab,
    tabs: CONTRACT_TABS.map((item) => ({ tab: item, href: listHref(item, customerId) })),
    filter:
      customerId === undefined
        ? null
        : {
            text:
              customer.data === undefined
                ? t('holds.filteredByCustomer')
                : t('contracts.forCustomer', { name: customer.data.fullName }),
            clearHref: listHref(tab, undefined),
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
