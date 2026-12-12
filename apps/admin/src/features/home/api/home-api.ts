import {
  alertListSchema,
  type AcknowledgeAlertRequest,
  type AlertList,
} from '@motorent/contracts/alerts';
import { todayResponseSchema, type TodayResponse } from '@motorent/contracts/today';
import { apiFetch } from '~/lib/http/api-client';

/** Hôm nay (ADM-HOME01): what goes out and comes back, and what needs doing. */
export const homeApi = {
  today: (): Promise<TodayResponse> => apiFetch('/today', { schema: todayResponseSchema }),
  alerts: (): Promise<AlertList> => apiFetch('/alerts', { schema: alertListSchema }),
  acknowledge: (body: AcknowledgeAlertRequest): Promise<void> =>
    apiFetch('/alerts/acknowledgements', { method: 'POST', body }),
};
