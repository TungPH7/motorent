import { useFormatter } from 'use-intl';

/** A calendar day (`YYYY-MM-DD`) as the shop reads it, never shifted by a time zone. */
export function useFormatCalendarDay(): (day: string) => string {
  const format = useFormatter();
  return (day) =>
    format.dateTime(new Date(`${day}T00:00:00.000Z`), {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      timeZone: 'UTC',
    });
}
