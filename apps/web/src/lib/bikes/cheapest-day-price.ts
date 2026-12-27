import type { PublicBikeModel } from '@motorent/contracts/public-site';

/** The lowest day price of the listed models, in dong; a model without one is left out. */
export function cheapestDayVnd(models: readonly Pick<PublicBikeModel, 'dayVnd'>[]): number | null {
  const prices = models.map((model) => model.dayVnd).filter((vnd) => vnd > 0);
  return prices.length > 0 ? Math.min(...prices) : null;
}
