import { useState } from 'react';
import type { MaskBox } from '~/lib/photos/mask-box';
import type { ModelPhoto } from '~/lib/photos/model-photos';

interface Pictured {
  photo: ModelPhoto | null;
  box: MaskBox | null;
}

/** A photo laid in a poster: the one on show, or one kept ready to be. */
export interface LaidBike<B extends Pictured> {
  bike: B;
  photo: ModelPhoto;
  shown: boolean;
  /** It came because a guest pointed at its bike or chose it, so it is fetched at once. */
  called: boolean;
}

export interface LaidBikes<U extends Pictured & { key: string }, C extends Pictured> {
  bikes: LaidBike<U | C>[];
  /** The bike in the poster, and its place; undefined while the api lists none. */
  unit: U | undefined;
  current: number;
  /** The guest chose it. */
  picked: boolean;
  choose: (key: string) => void;
  near: (key: string) => void;
}

/**
 * Which of a model's bikes stands in a poster, and the photos laid there. It starts with the bike at
 * `first`, or with the model's `cover` while the api lists no bike. A photo is fetched when its bike
 * is pointed at or chosen, and then stays laid, so going back to it shows it at once.
 */
export function useLaidBikes<U extends Pictured & { key: string }, C extends Pictured>(
  units: readonly U[],
  first: number,
  cover: C | null,
): LaidBikes<U, C> {
  const [pickedKey, setPickedKey] = useState<string | null>(null);
  const [called, setCalled] = useState<readonly string[]>([]);

  const pickedAt = units.findIndex(({ key }) => key === pickedKey);
  const current = pickedAt === -1 ? first : pickedAt;
  const unit = units[current];

  const near = (key: string) =>
    setCalled((before) => (before.includes(key) ? before : [...before, key]));

  const start = units.length > 0 ? units[first] : cover;
  const calledUnits = called.flatMap((key) => units.find((other) => other.key === key) ?? []);
  // Bikes of one colour share a photo: it is laid once.
  const bikes = new Map<string, LaidBike<U | C>>();
  for (const [index, bike] of [start, ...calledUnits].entries()) {
    if (!bike?.photo || bikes.has(bike.photo.src)) continue;
    bikes.set(bike.photo.src, {
      bike,
      photo: bike.photo,
      shown: unit === undefined || unit.photo?.src === bike.photo.src,
      called: index > 0,
    });
  }

  return {
    bikes: [...bikes.values()],
    unit,
    current,
    picked: pickedAt !== -1,
    choose: (key) => {
      near(key);
      setPickedKey(key);
    },
    near,
  };
}
