import type { PublicBikeModel } from '@motorent/contracts/public-site';
import { posterStatus, type PosterContext } from './poster-mark';

/** A model as `modelStatus` reads it; every `PublicBikeModel` is one. */
type CountedModel = Pick<PublicBikeModel, 'availability'> & {
  units: readonly Pick<PublicBikeModel['units'][number], 'availability'>[];
};

/**
 * Today's status of a model with several bikes, counted: "3 of 4 free today", "All 3 rented out".
 * The model's own words for one bike, for none listed, and for bikes away for different reasons:
 * a bike in maintenance is not rented out.
 */
export function modelStatus(
  { availability, units }: CountedModel,
  context: Pick<PosterContext, 'locale' | 'now' | 't'>,
): string {
  const { t } = context;
  const count = units.length;
  if (count < 2) return posterStatus(availability, context);
  const having = (status: typeof availability.status) =>
    units.filter((unit) => unit.availability.status === status).length;
  const free = having('AVAILABLE_TODAY');
  if (free === count) return t('units.count.all', { count });
  if (free > 0) return t('units.count.some', { free, count });
  if (having('BACK_ON') === count) return t('units.count.rentedOut', { count });
  return posterStatus(availability, context);
}
