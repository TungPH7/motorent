import {
  calendarResponseSchema,
  type CalendarQuery,
  type CalendarResponse,
} from '@motorent/contracts/calendar';
import { apiFetch } from '~/lib/http/api-client';

export const calendarApi = {
  /** The vehicles in use and their holds over [from, to). */
  get: ({ from, to }: CalendarQuery): Promise<CalendarResponse> =>
    apiFetch(`/calendar?${new URLSearchParams({ from, to }).toString()}`, {
      schema: calendarResponseSchema,
    }),
};
