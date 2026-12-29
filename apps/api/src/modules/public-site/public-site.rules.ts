import type { ModelAvailabilityStatus } from '@motorent/contracts/availability';
import type { PublicBikeUnit } from '@motorent/contracts/public-site';

const STATUS_RANK: Record<ModelAvailabilityStatus, number> = {
  AVAILABLE_TODAY: 0,
  BACK_ON: 1,
  MAINTENANCE: 2,
};

/** Free today first, then by the day each is back, then in maintenance; equals by plate. */
export function sortUnits(units: readonly PublicBikeUnit[]): PublicBikeUnit[] {
  return [...units].sort(
    (a, b) =>
      STATUS_RANK[a.availability.status] - STATUS_RANK[b.availability.status] ||
      // Only BACK_ON has a date; shop dates sort as text.
      (a.availability.availableFrom ?? '').localeCompare(b.availability.availableFrom ?? '') ||
      a.plate.localeCompare(b.plate),
  );
}
