import { z } from 'zod';
import { calendarDateSchema } from './dates.js';
import type { TechnicalStatus } from './fleet.js';
import { addCalendarDays, shopDateOf, shopDayStart } from './shop-time.js';

/** What the public site says of a model (spec §6.4): free today, back on a date, or in the shop. */
export const MODEL_AVAILABILITIES = ['AVAILABLE_TODAY', 'BACK_ON', 'MAINTENANCE'] as const;
export type ModelAvailabilityStatus = (typeof MODEL_AVAILABILITIES)[number];

export const modelAvailabilitySchema = z.object({
  status: z.enum(MODEL_AVAILABILITIES),
  /**
   * Only for BACK_ON: the shop date the first bike is free again, today's when a guest brings it
   * back later today; null when it is overdue, so nobody knows the day.
   */
  availableFrom: calendarDateSchema.nullable(),
});
export type ModelAvailability = z.infer<typeof modelAvailabilitySchema>;

/** A time a bike is taken, half-open: free again at `until`. */
export interface BusyInterval {
  from: Date;
  /** For a rental, the agreed return time, also when it has passed. */
  until: Date;
  /** The guest has the bike now, also when `from` (the agreed pickup time) is still ahead. */
  withGuest: boolean;
}

interface BikeCalendar {
  technicalStatus: TechnicalStatus;
  busy: readonly BusyInterval[];
}

export interface AvailabilityInput {
  vehicles: readonly BikeCalendar[];
  now: Date;
}

/** A bike counts as free only for a whole rental day (24 hours, spec §6.3.2) before it is taken. */
export const MIN_FREE_WINDOW_MS = 24 * 60 * 60 * 1000;

/** The start of the first free stretch from `start` that lasts a rental day; shorter gaps are skipped. */
function freeFrom(busy: readonly BusyInterval[], start: number): number {
  const sorted = [...busy].sort((a, b) => a.from.getTime() - b.from.getTime());
  let at = start;
  for (const interval of sorted) {
    if (interval.from.getTime() - at >= MIN_FREE_WINDOW_MS) break;
    at = Math.max(at, interval.until.getTime());
  }
  return at;
}

/**
 * One bike's status. A guest who has it now makes it BACK_ON, never free today: back on the day it
 * is really free, or on no known day once the agreed return time has come. Any other bike is free
 * "today" when it is free for a rental day from before midnight tonight, shop time.
 */
function bikeAvailability({ technicalStatus, busy }: BikeCalendar, now: Date): ModelAvailability {
  if (technicalStatus !== 'AVAILABLE') return { status: 'MAINTENANCE', availableFrom: null };
  const returns = busy.filter((interval) => interval.withGuest).map(({ until }) => until.getTime());
  if (returns.some((until) => until <= now.getTime())) {
    return { status: 'BACK_ON', availableFrom: null };
  }
  const free = freeFrom(busy, Math.max(now.getTime(), ...returns));
  const tomorrow = shopDayStart(addCalendarDays(shopDateOf(now), 1)).getTime();
  if (returns.length === 0 && free < tomorrow) {
    return { status: 'AVAILABLE_TODAY', availableFrom: null };
  }
  return { status: 'BACK_ON', availableFrom: shopDateOf(new Date(free)) };
}

/**
 * A model's status from its bikes' (spec §6.4): free today with one free bike, else back on the
 * earliest day known, else on no known day while a bike is overdue; in maintenance when every bike
 * is. A single bike's status is this rule applied to that bike alone.
 */
export function modelAvailability({ vehicles, now }: AvailabilityInput): ModelAvailability {
  const bikes = vehicles.map((vehicle) => bikeAvailability(vehicle, now));
  if (bikes.some(({ status }) => status === 'AVAILABLE_TODAY')) {
    return { status: 'AVAILABLE_TODAY', availableFrom: null };
  }
  const rented = bikes.filter(({ status }) => status === 'BACK_ON');
  if (rented.length === 0) return { status: 'MAINTENANCE', availableFrom: null };
  // Shop dates sort as text.
  const [earliest = null] = rented.flatMap(({ availableFrom }) => availableFrom ?? []).sort();
  return { status: 'BACK_ON', availableFrom: earliest };
}
