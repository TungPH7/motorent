import type { Contract } from '@motorent/contracts/contracts';
import type { Hold } from '@motorent/contracts/holds';
import { useState } from 'react';
import { useFormatter } from 'use-intl';
import { SHORT_DATE_TIME } from '~/lib/format/date-time-formats';
import { addShopDays, shopDate } from '~/lib/time/shop-time';
import { useToday } from '../../model/home-query';

/** When something is due: already late, later today, or tomorrow. */
export type DueGroup = 'LATE' | 'TODAY' | 'TOMORROW';
const DUE_GROUPS: readonly DueGroup[] = ['LATE', 'TODAY', 'TOMORROW'];

export interface Grouped<T> {
  group: DueGroup;
  items: T[];
}

function groupBy<T>(items: readonly T[], timeOf: (item: T) => string, now: number): Grouped<T>[] {
  const today = shopDate(new Date(now));
  const groupOf = (item: T): DueGroup => {
    const time = new Date(timeOf(item));
    if (time.getTime() < now) return 'LATE';
    return shopDate(time) === today ? 'TODAY' : 'TOMORROW';
  };
  return DUE_GROUPS.map((group) => ({
    group,
    items: items.filter((item) => groupOf(item) === group),
  })).filter((entry) => entry.items.length > 0);
}

/** Hôm nay's two lists: bikes going out (holds) and coming back (rentals), by when they are due. */
export function useTodayLists() {
  const format = useFormatter();
  const query = useToday();
  // Read once: the page refreshes its data every few minutes and the groups follow it.
  const [now] = useState(() => Date.now());
  const pickups = query.data?.pickups ?? [];
  const returns = query.data?.returns ?? [];
  return {
    isLoading: query.isPending,
    isError: query.isError,
    retry: () => void query.refetch(),
    rentals: query.data?.rentals ?? null,
    nothingDue: query.isSuccess && pickups.length === 0 && returns.length === 0,
    pickups: groupBy<Hold>(pickups, (hold) => hold.pickupAt, now),
    returns: groupBy<Contract>(returns, (contract) => contract.returnAt, now),
    tomorrowDate: shopDate(addShopDays(new Date(now), 1)),
    time: (iso: string) => format.dateTime(new Date(iso), SHORT_DATE_TIME),
  };
}
