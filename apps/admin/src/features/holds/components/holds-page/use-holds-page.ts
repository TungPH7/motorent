import type { Hold, HoldStatus } from '@motorent/contracts/holds';
import { useSearchParams } from 'react-router';
import { useFormatter } from 'use-intl';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { useCustomer } from '~/lib/customers/customers-query';
import { SHORT_DATE_TIME } from '~/lib/format/date-time-formats';
import { errorMessage } from '~/lib/http/error-message';
import { useHoldList } from '~/lib/holds/holds-query';

/** The tabs of the list: holds still open, and those cancelled. */
export const HOLD_TABS = ['HELD', 'CANCELLED'] as const satisfies readonly HoldStatus[];
export type HoldTab = (typeof HOLD_TABS)[number];

function listHref(tab: HoldTab, customerId: string | undefined): string {
  const query = new URLSearchParams();
  if (tab !== 'HELD') query.set('status', tab);
  if (customerId !== undefined) query.set('customerId', customerId);
  const search = query.toString();
  return search === '' ? '/holds' : `/holds?${search}`;
}

/** ADM-HOLD01: the holds of a tab, maybe of one guest (`?customerId=` from the customer page). */
export function useHoldsPage() {
  const t = useDynamicTranslations();
  const format = useFormatter();
  const [params] = useSearchParams();
  const tab: HoldTab = params.get('status') === 'CANCELLED' ? 'CANCELLED' : 'HELD';
  const customerId = params.get('customerId') ?? undefined;
  const query = useHoldList(tab, customerId);
  const customer = useCustomer(customerId);
  const customerName = customer.data?.fullName;
  return {
    tab,
    tabs: HOLD_TABS.map((item) => ({ tab: item, href: listHref(item, customerId) })),
    filter:
      customerId === undefined
        ? null
        : {
            text:
              customerName === undefined
                ? t('holds.filteredByCustomer')
                : t('holds.filteredBy', { name: customerName }),
            clearHref: listHref(tab, undefined),
          },
    holds: query.data?.data,
    isLoading: query.isPending,
    errorText: query.isError ? errorMessage(t, query.error) : null,
    retry: () => void query.refetch(),
    timeRange: (hold: Hold) =>
      format.dateTimeRange(new Date(hold.pickupAt), new Date(hold.returnAt), SHORT_DATE_TIME),
  };
}
