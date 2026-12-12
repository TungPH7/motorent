import {
  cashClosingListSchema,
  cashClosingSchema,
  cashPeriodSchema,
  depositsHeldSchema,
  type CashClosing,
  type CashClosingList,
  type CashPeriod,
  type DepositsHeld,
  type SubmitCashClosingRequest,
} from '@motorent/contracts/cash';
import { apiFetch } from '~/lib/http/api-client';

/** Tiền cuối ngày (ADM-CASH01): each person's drawer, their closings, the owner's confirmation. */
export const cashApi = {
  /** One's own drawer, or, for the owner, someone else's. */
  current: (userId?: string): Promise<CashPeriod> =>
    apiFetch(
      userId === undefined
        ? '/cash-closings/current'
        : `/cash-closings/current?${new URLSearchParams({ userId }).toString()}`,
      { schema: cashPeriodSchema },
    ),
  depositsHeld: (): Promise<DepositsHeld> =>
    apiFetch('/cash-closings/deposits-held', { schema: depositsHeldSchema }),
  list: (): Promise<CashClosingList> =>
    apiFetch('/cash-closings', { schema: cashClosingListSchema }),
  submit: (body: SubmitCashClosingRequest): Promise<CashClosing> =>
    apiFetch('/cash-closings', { method: 'POST', body, schema: cashClosingSchema }),
  confirm: (id: string): Promise<CashClosing> =>
    apiFetch(`/cash-closings/${encodeURIComponent(id)}/confirm`, {
      method: 'POST',
      schema: cashClosingSchema,
    }),
};
