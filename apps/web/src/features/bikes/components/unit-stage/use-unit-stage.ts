import { useState } from 'react';
import { FULL_ROWS } from '../paint-card/full-rows';
import { useLaidBikes } from '../poster-bike/use-laid-bikes';
import type { StageFace, StageUnit, StageView } from './stage-view';

/** How the card is laid out: by how many bikes there are to pick from. */
export type StageKind = 'none' | 'one' | 'few' | 'five' | 'many';

export function stageKind(count: number): StageKind {
  if (count === 0) return 'none';
  if (count === 1) return 'one';
  if (count > FULL_ROWS) return 'many';
  return count === FULL_ROWS ? 'five' : 'few';
}

/**
 * The bike on the stage. It starts with the one the server chose, so the first paint already shows
 * it. The picture's change is said once, and only when the picture does change: two red bikes share
 * a photo, and the radio has said which one was chosen.
 */
export function useUnitStage({ units, start, model }: StageView) {
  const { bikes, unit, current, choose, near } = useLaidBikes<StageUnit, StageFace>(
    units,
    start,
    model,
  );
  const [changed, setChanged] = useState(false);
  return {
    bikes,
    unit,
    current,
    near,
    face: unit ?? model,
    kind: stageKind(units.length),
    said: changed && unit ? unit.announce : '',
    choose: (key: string) => {
      const next = units.find((other) => other.key === key);
      if (next && next.announce !== unit?.announce) setChanged(true);
      choose(key);
    },
  };
}
