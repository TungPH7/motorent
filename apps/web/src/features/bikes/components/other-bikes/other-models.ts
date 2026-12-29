import type { PublicBikeModel } from '@motorent/contracts/public-site';

/** A model's page shows this many of the others. */
const MAX_OTHERS = 2;

/** The models a model's page leads to next, in the shop's order. */
export const otherModels = (models: readonly PublicBikeModel[], slug: string): PublicBikeModel[] =>
  models.filter((model) => model.slug !== slug).slice(0, MAX_OTHERS);
