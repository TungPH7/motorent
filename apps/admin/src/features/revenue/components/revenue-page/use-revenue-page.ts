import {
  addCalendarDays,
  periodRange,
  REVENUE_GRANULARITIES,
  type RevenueGranularity,
} from '@motorent/contracts/shop-time';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { useCountUp } from '~/lib/motion/use-count-up';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { errorMessage } from '~/lib/http/error-message';
import { shopDate } from '~/lib/time/shop-time';
import { revenueApi, type RevenueRange } from '../../api/revenue-api';

/** Years offered for the month view: this one and a few before it. */
const YEARS_SHOWN = 5;

/**
 * Doanh thu (ADM-REV01, owner): the days of a month, the months of a year, or every year; the
 * view and the period stay in the address bar.
 */
export function useRevenuePage() {
  const t = useDynamicTranslations();
  const [params, setParams] = useSearchParams();
  const [today] = useState(() => shopDate(new Date()));
  const asked = params.get('granularity');
  const granularity: RevenueGranularity = REVENUE_GRANULARITIES.find((g) => g === asked) ?? 'DAY';
  const fallback = granularity === 'DAY' ? today.slice(0, 7) : today.slice(0, 4);
  const period = granularity === 'YEAR' ? null : (params.get('period') ?? fallback);
  const query = useQuery({
    queryKey: ['revenue', granularity, period],
    queryFn: () => revenueApi.summary(granularity, period),
  });
  let range: RevenueRange | null = null;
  if (granularity !== 'YEAR' && period !== null) {
    const { from, to } = periodRange(granularity, period);
    range = { from, to: addCalendarDays(to, -1) };
  }
  const thisYear = Number(today.slice(0, 4));
  /** The period's total counts up to its value, Vitrea's figure effect. */
  const shownTotalVnd = useCountUp(query.data?.totalVnd ?? 0);
  return {
    shownTotalVnd,
    granularity,
    period,
    range,
    years: Array.from({ length: YEARS_SHOWN }, (_, index) => String(thisYear - index)),
    setGranularity: (next: RevenueGranularity) => setParams({ granularity: next }),
    setPeriod: (next: string) => setParams({ granularity, period: next }),
    revenue: query.data,
    isLoading: query.isPending,
    errorText: query.isError ? errorMessage(t, query.error) : null,
    retry: () => void query.refetch(),
    vnd: (amount: number) => t('common.vnd', { amount }),
  };
}
