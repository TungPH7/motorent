import {
  adjustmentListSchema,
  revenuePaymentListSchema,
  revenueResponseSchema,
  type AdjustmentList,
  type RevenuePaymentList,
  type RevenueResponse,
} from '@motorent/contracts/revenue';
import type { RevenueGranularity } from '@motorent/contracts/shop-time';
import { apiFetch } from '~/lib/http/api-client';

/** A range of shop days, both included, and optionally one person. */
export interface RevenueRange {
  from: string;
  to: string;
  userId?: string | undefined;
}

const rangeQuery = ({ from, to, userId }: RevenueRange) =>
  new URLSearchParams({ from, to, ...(userId === undefined ? {} : { userId }) }).toString();

/** Doanh thu (ADM-REV01, owner): the totals, and the lists behind the CSV export. */
export const revenueApi = {
  summary: (granularity: RevenueGranularity, period: string | null): Promise<RevenueResponse> =>
    apiFetch(
      `/revenue?${new URLSearchParams({ granularity, ...(period === null ? {} : { period }) }).toString()}`,
      { schema: revenueResponseSchema },
    ),
  payments: (range: RevenueRange): Promise<RevenuePaymentList> =>
    apiFetch(`/revenue/payments?${rangeQuery(range)}`, { schema: revenuePaymentListSchema }),
  adjustments: (range: RevenueRange): Promise<AdjustmentList> =>
    apiFetch(`/revenue/adjustments?${rangeQuery(range)}`, { schema: adjustmentListSchema }),
};
