import type { CalendarVehicle } from '@motorent/contracts/calendar';
import { useId } from 'react';
import { useFormatter, useTranslations } from 'use-intl';
import { SHORT_DATE_TIME } from '~/lib/format/date-time-formats';
import type { CalendarBar } from '../../model/calendar-bars';
import { useCalendar, type CalendarDay } from '../../model/use-calendar';

const WEEKDAY = { weekday: 'short' } as const;
const DAY_MONTH = { day: 'numeric', month: 'numeric' } as const;
const DAY_MONTH_YEAR = { day: 'numeric', month: 'numeric', year: 'numeric' } as const;
const SPOKEN_DATE = { dateStyle: 'full' } as const;

/** The calendar with its words: day headings, lane names, what each bar and spot says aloud. */
export function useCalendarPage() {
  const t = useTranslations();
  const format = useFormatter();
  const idPrefix = useId();
  const calendar = useCalendar();
  /** A hold past its pick-up, or a rental past its return. */
  const overdueText = (bar: CalendarBar) =>
    bar.kind === 'HOLD' ? t('holds.overdue') : t('contracts.overdue');
  return {
    ...calendar,
    rangeLabel: format.dateTimeRange(calendar.firstDay, calendar.lastDay, DAY_MONTH_YEAR),
    dayHeading: (day: CalendarDay) => ({
      weekday: format.dateTime(day.at, WEEKDAY),
      date: format.dateTime(day.at, DAY_MONTH),
    }),
    laneId: (vehicle: CalendarVehicle) => `${idPrefix}-${vehicle.id}`,
    newHoldHref: (vehicle: CalendarVehicle, day: CalendarDay) =>
      `/holds/new?${new URLSearchParams({ vehicleId: vehicle.id, date: day.date }).toString()}`,
    spotLabel: (day: CalendarDay) =>
      t('calendar.holdOn', { date: format.dateTime(day.at, SPOKEN_DATE) }),
    overdueText,
    barLabel: (bar: CalendarBar) =>
      format.list(
        [
          bar.customerName,
          bar.overdue ? overdueText(bar) : null,
          bar.missingPhotos ? t('calendar.missingPhotos') : null,
          format.dateTimeRange(new Date(bar.pickupAt), new Date(bar.returnAt), SHORT_DATE_TIME),
        ].filter((part): part is string => part !== null),
        { type: 'unit', style: 'short' },
      ),
  };
}
