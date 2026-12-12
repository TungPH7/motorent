import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useFormatter } from 'use-intl';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { SHORT_DATE_TIME } from '~/lib/format/date-time-formats';
import { useUserOptions } from '~/lib/users/users-query';
import { revenueApi, type RevenueRange } from '../../api/revenue-api';

/** Discounts, surcharges and money given back in the period, by whom (§6.3.2, §6.3.4). */
export function useAdjustmentsList(range: RevenueRange) {
  const t = useDynamicTranslations();
  const format = useFormatter();
  const [userId, setUserId] = useState('');
  const users = useUserOptions(true);
  const query = useQuery({
    queryKey: ['revenue', 'adjustments', range.from, range.to, userId],
    queryFn: () => revenueApi.adjustments({ ...range, userId: userId === '' ? undefined : userId }),
  });
  return {
    userId,
    setUserId,
    staff: (users.data?.data ?? []).map((user) => ({ id: user.id, name: user.displayName })),
    rows: query.data?.data ?? [],
    isLoading: query.isPending,
    when: (iso: string) => format.dateTime(new Date(iso), SHORT_DATE_TIME),
    vnd: (amount: number) => t('common.vnd', { amount }),
  };
}
