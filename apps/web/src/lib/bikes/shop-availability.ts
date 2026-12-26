import type { PublicBikeModel } from '@motorent/contracts/public-site';

/** Whether the shop has a bike to rent today: any listed model available today (§6.4). */
export function shopAvailableToday(
  models: readonly Pick<PublicBikeModel, 'availability'>[],
): boolean {
  return models.some((model) => model.availability.status === 'AVAILABLE_TODAY');
}
