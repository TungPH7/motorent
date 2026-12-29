import type { ModelAvailability } from '@motorent/contracts/availability';
import type { BikeColor } from '@motorent/contracts/bike-colors';
import type { PublicBikeModel } from '@motorent/contracts/public-site';

export type PublicUnit = PublicBikeModel['units'][number];

/** A bike as the site reads it: a `PublicUnit`, or one whose colour nobody has set. */
export type ListedUnit = Omit<PublicUnit, 'color'> & { color: BikeColor | null };

/** The groups of the list; an overdue bike, back on no known day, comes after those with a day. */
function rank({ status, availableFrom }: ModelAvailability): number {
  switch (status) {
    case 'AVAILABLE_TODAY':
      return 0;
    case 'BACK_ON':
      return availableFrom === null ? 2 : 1;
    case 'MAINTENANCE':
      return 3;
  }
}

const year = ({ modelYear }: ListedUnit) => modelYear ?? 0;

/**
 * Free first (same colours together, newest year first), then by return day, then overdue, then
 * maintenance. The colour with the newest bike leads; equals keep the api's order.
 */
export function unitOrder<U extends ListedUnit>(units: readonly U[]): U[] {
  const free = units
    .filter(({ availability }) => rank(availability) === 0)
    .sort((a, b) => year(b) - year(a));
  // Newest first, so each colour stands where its newest bike does.
  const colors = [...new Set(free.map(({ color }) => color))];
  const others = units
    .filter(({ availability }) => rank(availability) > 0)
    .sort(
      (a, b) =>
        rank(a.availability) - rank(b.availability) ||
        // Shop dates sort as text.
        (a.availability.availableFrom ?? '').localeCompare(b.availability.availableFrom ?? ''),
    );
  return [...colors.flatMap((color) => free.filter((unit) => unit.color === color)), ...others];
}
