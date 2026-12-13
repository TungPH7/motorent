import type { PublicBikeModel } from '@motorent/contracts/public-site';

/** The plans a bike is rented by, shortest first. */
export const PLAN_KEYS = ['hour', 'day', 'week', 'month'] as const;
export type PlanKey = (typeof PLAN_KEYS)[number];

/** A model's price for a plan; 0 means the shop does not offer it. */
export function planPrice(model: PublicBikeModel, plan: PlanKey): number {
  switch (plan) {
    case 'hour':
      return model.hourVnd;
    case 'day':
      return model.dayVnd;
    case 'week':
      return model.weekVnd;
    case 'month':
      return model.monthVnd;
  }
}

/** The plans the shop offers for a model, with their prices. */
export function offeredPlans(model: PublicBikeModel): { key: PlanKey; vnd: number }[] {
  return PLAN_KEYS.map((key) => ({ key, vnd: planPrice(model, key) })).filter(
    (plan) => plan.vnd > 0,
  );
}
