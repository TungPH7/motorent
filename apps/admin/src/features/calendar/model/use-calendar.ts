import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { CALENDAR_QUERY_KEY } from '~/lib/holds/schedule-cache';
import { errorMessage } from '~/lib/http/error-message';
import { addShopDays, shopDate, shopDayStart } from '~/lib/time/shop-time';
import { calendarApi } from '../api/calendar-api';
import { calendarBars } from './calendar-bars';

/** A week on screen, today first: what a shop of a few bikes plans ahead. */
export const CALENDAR_DAYS_SHOWN = 7;

export interface CalendarDay {
  /** YYYY-MM-DD on the shop's clock */
  date: string;
  /** Midnight of that day */
  at: Date;
  isToday: boolean;
}

/** ADM-CAL01: the week shown (from midnight, shop time), its days, vehicles and hold bars. */
export function useCalendar() {
  const t = useDynamicTranslations();
  const [start, setStart] = useState(() => shopDayStart(new Date()));
  const [today, setToday] = useState(() => shopDate(new Date()));
  const end = addShopDays(start, CALENDAR_DAYS_SHOWN);
  const from = start.toISOString();
  const to = end.toISOString();
  const query = useQuery({
    queryKey: [...CALENDAR_QUERY_KEY, from, to],
    queryFn: () => calendarApi.get({ from, to }),
    placeholderData: keepPreviousData,
  });
  const days: CalendarDay[] = Array.from({ length: CALENDAR_DAYS_SHOWN }, (_, index) => {
    const at = addShopDays(start, index);
    const date = shopDate(at);
    return { date, at, isToday: date === today };
  });
  const bars = query.data
    ? calendarBars(
        query.data.entries,
        { start: start.getTime(), end: end.getTime() },
        // A late rental is drawn up to when the calendar was read.
        query.dataUpdatedAt,
      )
    : [];
  return {
    days,
    firstDay: start,
    lastDay: addShopDays(start, CALENDAR_DAYS_SHOWN - 1),
    vehicles: query.data?.vehicles,
    barsOf: (vehicleId: string) => bars.filter((bar) => bar.vehicleId === vehicleId),
    isLoading: query.isPending,
    errorText: query.isError ? errorMessage(t, query.error) : null,
    retry: () => void query.refetch(),
    previousWeek: () => setStart((current) => addShopDays(current, -CALENDAR_DAYS_SHOWN)),
    nextWeek: () => setStart((current) => addShopDays(current, CALENDAR_DAYS_SHOWN)),
    goToday: () => {
      const now = new Date();
      setStart(shopDayStart(now));
      setToday(shopDate(now));
    },
  };
}
