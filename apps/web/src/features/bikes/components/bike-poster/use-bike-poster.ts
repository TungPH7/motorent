import { useState } from 'react';
import { firstUnit } from '~/lib/bikes/first-unit';
import type { PosterMark } from '~/lib/bikes/poster-mark';
import type { MaskBox } from '~/lib/photos/mask-box';
import type { ModelPhoto } from '~/lib/photos/model-photos';
import type { PosterUnit, PosterView } from '../bike-list-page/poster-views';

/** A photo laid in the poster: the one on show, or one kept ready to be. */
interface LaidBike {
  photo: ModelPhoto;
  box: MaskBox | null;
  shown: boolean;
  /** It came because a guest pointed at its bike or chose it, so it is fetched at once. */
  called: boolean;
}

export interface BikePosterState {
  bikes: LaidBike[];
  /** The bike in the poster; undefined while the api lists none. */
  unit: PosterUnit | undefined;
  /** The place of the bike the poster starts with, and of the one in it now. */
  first: number;
  current: number;
  /** The key of the bike whose chip is marked and which the link leads to; null for none. */
  chosen: string | null;
  mark: PosterMark | null;
  choose: (key: string) => void;
  near: (key: string) => void;
}

/**
 * Which of the model's bikes stands in the poster. It starts with the first that is free, already
 * chosen; on a poster with every bike out nothing is chosen for the guest, and a model's only bike
 * leaves no choice. A photo is fetched when its chip is pointed at or chosen, and then stays laid,
 * so going back to it shows it at once.
 */
export function useBikePoster(poster: PosterView): BikePosterState {
  const { units, gone, photo, box } = poster;
  const [picked, setPicked] = useState<string | null>(null);
  const [called, setCalled] = useState<readonly string[]>([]);

  const first = firstUnit(units);
  const pickedAt = units.findIndex(({ key }) => key === picked);
  const current = pickedAt === -1 ? first : pickedAt;
  const unit = units[current];
  const isChosen = pickedAt !== -1 || (units.length > 1 && !gone);

  const near = (key: string) =>
    setCalled((before) => (before.includes(key) ? before : [...before, key]));

  const start = units.length > 0 ? units[first] : { photo, box };
  const calledUnits = called.flatMap((key) => units.find((other) => other.key === key) ?? []);
  // Bikes of one colour share a photo: it is laid once.
  const bikes = new Map<string, LaidBike>();
  for (const [index, bike] of [start, ...calledUnits].entries()) {
    if (!bike?.photo || bikes.has(bike.photo.src)) continue;
    bikes.set(bike.photo.src, {
      photo: bike.photo,
      box: bike.box,
      shown: unit === undefined || unit.photo?.src === bike.photo.src,
      called: index > 0,
    });
  }

  return {
    bikes: [...bikes.values()],
    unit,
    first,
    current,
    chosen: isChosen ? (unit?.key ?? null) : null,
    // The wall says when the bike in the poster is back, not when another is.
    mark: gone && pickedAt !== -1 && unit ? unit.mark : poster.mark,
    choose: (key) => {
      near(key);
      setPicked(key);
    },
    near,
  };
}
