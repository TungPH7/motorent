import type { QueryClient } from '@tanstack/react-query';

/** Everything cached about holds (lists and details) and the vehicle calendar built from them. */
export const HOLDS_QUERY_KEY = ['holds'] as const;
export const CALENDAR_QUERY_KEY = ['calendar'] as const;

/** A hold was added, changed or cancelled: every list of holds and the calendar are asked again. */
export function refreshSchedule(client: QueryClient): void {
  void client.invalidateQueries({ queryKey: HOLDS_QUERY_KEY });
  void client.invalidateQueries({ queryKey: CALENDAR_QUERY_KEY });
}
