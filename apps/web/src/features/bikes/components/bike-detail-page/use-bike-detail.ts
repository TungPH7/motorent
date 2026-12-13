import type { PublicBikeModel } from '@motorent/contracts/public-site';

export type PlanKey = 'hour' | 'day' | 'week' | 'month';
export type SpecKey = 'engine' | 'motor' | 'topSpeed' | 'range' | 'storage' | 'seat' | 'weight';

/** The plans the shop offers for a model: a price of 0 means no such plan. */
export function offeredPlans(model: PublicBikeModel): { key: PlanKey; vnd: number }[] {
  const plans: { key: PlanKey; vnd: number }[] = [
    { key: 'hour', vnd: model.hourVnd },
    { key: 'day', vnd: model.dayVnd },
    { key: 'week', vnd: model.weekVnd },
    { key: 'month', vnd: model.monthVnd },
  ];
  return plans.filter((plan) => plan.vnd > 0);
}

/** The specs the owner entered, in reading order; unknown ones are left out. */
export function knownSpecs(model: PublicBikeModel): { key: SpecKey; value: number }[] {
  const specs: { key: SpecKey; value: number | null }[] = [
    { key: 'engine', value: model.engineCc },
    { key: 'motor', value: model.motorWatts },
    { key: 'topSpeed', value: model.topSpeedKmh },
    { key: 'range', value: model.rangeKm },
    { key: 'storage', value: model.storageLiters },
    { key: 'seat', value: model.seatHeightMm },
    { key: 'weight', value: model.weightKg },
  ];
  return specs.flatMap(({ key, value }) => (value === null ? [] : [{ key, value }]));
}
