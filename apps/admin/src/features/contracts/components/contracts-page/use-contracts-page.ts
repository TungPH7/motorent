import type { Contract, ContractListStatus } from '@motorent/contracts/contracts';
import { useSearchParams } from 'react-router';
import { useFormatter } from 'use-intl';
import { useSession } from '~/features/auth/model/use-session';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { useCustomer } from '~/lib/customers/customers-query';
import { useFleet } from '~/lib/fleet/fleet-query';
import { SHORT_DATE_TIME } from '~/lib/format/date-time-formats';
import { errorMessage } from '~/lib/http/error-message';
import { useUserOptions } from '~/lib/users/users-query';
import {
  CONTRACT_FILTER_KEYS,
  type ContractFilterKey,
  type ContractListFilter,
} from '../../api/contracts-api';
import { useContractList } from '../../model/contracts-query';

/** The tabs of the list: rentals under way, returned ones, and all of them for a lookup. */
export const CONTRACT_TABS = [
  'ACTIVE',
  'RETURNED',
  'ALL',
] as const satisfies readonly ContractListStatus[];
export type ContractTab = (typeof CONTRACT_TABS)[number];

/** The lookup filters the form edits (the guest filter comes from the guest's page). */
export type LookupFilters = Record<Exclude<ContractFilterKey, 'customerId'>, string>;

function listHref(tab: ContractTab, filters: Partial<Record<ContractFilterKey, string>>): string {
  const query = new URLSearchParams();
  if (tab !== 'ACTIVE') query.set('status', tab);
  for (const key of CONTRACT_FILTER_KEYS) {
    const value = filters[key];
    if (value !== undefined && value !== '') query.set(key, value);
  }
  const search = query.toString();
  return search === '' ? '/contracts' : `/contracts?${search}`;
}

/**
 * ADM-RENT01: rentals under way (the next return first), returned ones (the latest first), or all
 * of them; looked up by who entered them, a bike, shop days and text, kept in the address bar.
 */
export function useContractsPage() {
  const t = useDynamicTranslations();
  const format = useFormatter();
  const { user } = useSession();
  const isOwner = user?.role === 'OWNER';
  const [params, setParams] = useSearchParams();
  const status = params.get('status');
  const tab: ContractTab = status === 'RETURNED' || status === 'ALL' ? status : 'ACTIVE';
  const given = Object.fromEntries(
    CONTRACT_FILTER_KEYS.flatMap((key) => {
      const value = params.get(key);
      return value === null || value === '' ? [] : [[key, value]];
    }),
  ) as Partial<Record<ContractFilterKey, string>>;
  const filter: ContractListFilter = { status: tab, ...given };
  const query = useContractList(filter);
  const customer = useCustomer(given.customerId);
  const fleet = useFleet();
  const users = useUserOptions(isOwner);
  const lookup: LookupFilters = {
    createdById: given.createdById ?? '',
    vehicleId: given.vehicleId ?? '',
    from: given.from ?? '',
    to: given.to ?? '',
    q: given.q ?? '',
  };
  return {
    tab,
    tabs: CONTRACT_TABS.map((item) => ({ tab: item, href: listHref(item, given) })),
    lookup,
    isOwner,
    staffOptions: (users.data?.data ?? []).map((person) => ({
      id: person.id,
      name: person.displayName,
    })),
    vehicleOptions: (fleet.data?.vehicles ?? []).map((vehicle) => ({
      id: vehicle.id,
      plate: vehicle.plate,
    })),
    applyLookup: (next: LookupFilters) =>
      setParams(
        new URLSearchParams(
          listHref(tab, { customerId: given.customerId, ...next }).split('?')[1] ?? '',
        ),
      ),
    clearHref: listHref(tab, {}),
    hasLookup: Object.values(lookup).some((value) => value !== ''),
    filter:
      given.customerId === undefined
        ? null
        : {
            text:
              customer.data === undefined
                ? t('holds.filteredByCustomer')
                : t('contracts.forCustomer', { name: customer.data.fullName }),
            clearHref: listHref(tab, { ...given, customerId: undefined }),
          },
    contracts: query.data?.data,
    truncated: query.data?.truncated === true,
    /** Rentals under way are listed by return time; the other tabs newest first. */
    truncatedOrder: tab === 'ACTIVE' ? ('listed' as const) : ('newest' as const),
    /** The lookup form starts afresh whenever the address bar's filters change. */
    lookupKey: JSON.stringify(lookup),
    isLoading: query.isPending,
    errorText: query.isError ? errorMessage(t, query.error) : null,
    retry: () => void query.refetch(),
    /** From pick-up to the return: the real one once the bike is back. */
    timeRange: (contract: Contract) =>
      format.dateTimeRange(
        new Date(contract.pickupAt),
        new Date(contract.return?.returnedAt ?? contract.returnAt),
        SHORT_DATE_TIME,
      ),
  };
}
