import { z } from 'zod';
import { calendarDateSchema } from './dates.js';
import type { TechnicalStatus } from './fleet.js';
import { addCalendarDays, shopDateOf, shopDayStart } from './shop-time.js';

/** What the public site says of a model (spec §6.4): free today, back on a date, or in the shop. */
export const MODEL_AVAILABILITIES = ['AVAILABLE_TODAY', 'BACK_ON', 'MAINTENANCE'] as const;
export type ModelAvailabilityStatus = (typeof MODEL_AVAILABILITIES)[number];

export const modelAvailabilitySchema = z.object({
  status: z.enum(MODEL_AVAILABILITIES),
  /** The shop date the first bike is free again; only for BACK_ON. */
  availableFrom: calendarDateSchema.nullable(),
});
export type ModelAvailability = z.infer<typeof modelAvailabilitySchema>;

/** A time a bike is taken, half-open: free again at `until`. */
export interface BusyInterval {
  from: Date;
  until: Date;
}

export interface AvailabilityInput {
  vehicles: readonly { technicalStatus: TechnicalStatus; busy: readonly BusyInterval[] }[];
  now: Date;
}

/** A bike counts as free only for a whole rental day (24 hours, spec §6.3.2) before it is taken. */
export const MIN_FREE_WINDOW_MS = 24 * 60 * 60 * 1000;

/** The start of the first free stretch from now that lasts a rental day; shorter gaps are skipped. */
function freeFrom(busy: readonly BusyInterval[], now: Date): number {
  const sorted = [...busy].sort((a, b) => a.from.getTime() - b.from.getTime());
  let at = now.getTime();
  for (const interval of sorted) {
    if (interval.from.getTime() - at >= MIN_FREE_WINDOW_MS) break;
    at = Math.max(at, interval.until.getTime());
  }
  return at;
}

/**
 * A model's status from its bikes' calendars: rentals (a late one until now), holds still held;
 * a bike in maintenance cannot be rented. A bike free for a rental day from before midnight
 * tonight, shop time, makes the model free "today".
 */
export function modelAvailability({ vehicles, now }: AvailabilityInput): ModelAvailability {
  const rentable = vehicles.filter((vehicle) => vehicle.technicalStatus === 'AVAILABLE');
  if (rentable.length === 0) return { status: 'MAINTENANCE', availableFrom: null };
  const earliest = Math.min(...rentable.map((vehicle) => freeFrom(vehicle.busy, now)));
  const tomorrow = shopDayStart(addCalendarDays(shopDateOf(now), 1)).getTime();
  if (earliest < tomorrow) return { status: 'AVAILABLE_TODAY', availableFrom: null };
  return { status: 'BACK_ON', availableFrom: shopDateOf(new Date(earliest)) };
}
