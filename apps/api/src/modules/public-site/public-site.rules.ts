import type { BusyInterval, ModelAvailability } from '@motorent/contracts/availability';
import type { PublicBikeUnit } from '@motorent/contracts/public-site';
import { rentalSegments, type ScheduledRental } from '../../common/schedule/find-conflicts';

/** A bike's place in the list: an overdue one, back on no known day, comes after those with a day. */
function statusRank({ status, availableFrom }: ModelAvailability): number {
  switch (status) {
    case 'AVAILABLE_TODAY':
      return 0;
    case 'BACK_ON':
      return availableFrom === null ? 2 : 1;
    case 'MAINTENANCE':
      return 3;
  }
}

/** Free today first, then by the day each is back, then overdue, then in maintenance; equals by plate. */
export function sortUnits(units: readonly PublicBikeUnit[]): PublicBikeUnit[] {
  return [...units].sort(
    (a, b) =>
      statusRank(a.availability) - statusRank(b.availability) ||
      // Only a bike back on a known day has a date; shop dates sort as text.
      (a.availability.availableFrom ?? '').localeCompare(b.availability.availableFrom ?? '') ||
      a.plate.localeCompare(b.plate),
  );
}

/**
 * The time a rental not yet back keeps each of its bikes. The last one is with the guest until the
 * agreed return time, kept also when it has passed (the schedule of A2 moves it to now); a bike
 * handed back at a swap is not. A contract is saved at handover (spec §6.3.3), so the guest has the
 * bike even when the pickup time, often taken from the hold, is still ahead.
 */
export function rentalIntervals(
  rental: ScheduledRental,
  now: Date,
): (BusyInterval & { vehicleId: string })[] {
  const segments = rentalSegments(rental, now);
  return segments.map(({ vehicleId, from, until }, index) => {
    const isLast = index === segments.length - 1;
    return {
      vehicleId,
      from: new Date(from),
      until: isLast ? rental.returnAt : new Date(until),
      withGuest: isLast,
    };
  });
}
