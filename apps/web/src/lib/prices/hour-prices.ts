import type { PublicBikeModel } from '@motorent/contracts/public-site';
import { shortName } from '~/lib/bikes/short-name';

/** More bikes, or more prices, than these make a list too long for one sentence. */
const LISTED_BIKES = 3;
const LISTED_PRICES = 2;

export interface HourPriceGroup {
  hourVnd: number;
  /** The bikes at that price, by their short names. */
  names: string[];
}

export type HourPrices =
  | { kind: 'same'; hourVnd: number }
  /** One price for too many bikes to name, and others that are not rented by the hour. */
  | { kind: 'some'; hourVnd: number }
  | { kind: 'groups'; groups: HourPriceGroup[] }
  | { kind: 'range'; lowVnd: number; highVnd: number };

/**
 * What a sentence says of the bikes' hour prices: one price for all, each price with its bikes, or
 * the range when that would be long. Null when no bike is rented by the hour.
 */
export function hourPrices(
  models: readonly Pick<PublicBikeModel, 'name' | 'hourVnd'>[],
): HourPrices | null {
  const offered = models.filter(({ hourVnd }) => hourVnd > 0);
  const prices = [...new Set(offered.map(({ hourVnd }) => hourVnd))];
  const [first] = prices;
  if (first === undefined) return null;
  if (prices.length === 1 && offered.length === models.length) {
    return { kind: 'same', hourVnd: first };
  }
  if (prices.length > LISTED_PRICES || offered.length > LISTED_BIKES) {
    return prices.length === 1
      ? { kind: 'some', hourVnd: first }
      : { kind: 'range', lowVnd: Math.min(...prices), highVnd: Math.max(...prices) };
  }
  return {
    kind: 'groups',
    groups: prices.map((hourVnd) => ({
      hourVnd,
      names: offered
        .filter((model) => model.hourVnd === hourVnd)
        .map(({ name }) => shortName(name)),
    })),
  };
}
