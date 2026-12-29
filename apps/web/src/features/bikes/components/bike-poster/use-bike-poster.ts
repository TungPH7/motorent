import { firstUnit } from '~/lib/bikes/first-unit';
import type { PosterMark } from '~/lib/bikes/poster-mark';
import type { PosterUnit, PosterView } from '../bike-list-page/poster-views';
import { useLaidBikes, type LaidBikes } from '../poster-bike/use-laid-bikes';

type Cover = Pick<PosterView, 'photo' | 'box'>;

export interface BikePosterState extends Omit<LaidBikes<PosterUnit, Cover>, 'picked'> {
  /** The place of the bike the poster starts with. */
  first: number;
  /** The key of the bike whose chip is marked and which the link leads to; null for none. */
  chosen: string | null;
  mark: PosterMark | null;
}

/**
 * Which of the model's bikes stands in the poster. It starts with the first that is free, already
 * chosen; on a poster with every bike out nothing is chosen for the guest, and a model's only bike
 * leaves no choice.
 */
export function useBikePoster(poster: PosterView): BikePosterState {
  const { units, gone } = poster;
  const first = firstUnit(units);
  const { picked, ...laid } = useLaidBikes<PosterUnit, Cover>(units, first, poster);
  const isChosen = picked || (units.length > 1 && !gone);
  return {
    ...laid,
    first,
    chosen: isChosen ? (laid.unit?.key ?? null) : null,
    // The wall says when the bike in the poster is back, not when another is.
    mark: gone && picked && laid.unit ? laid.unit.mark : poster.mark,
  };
}
