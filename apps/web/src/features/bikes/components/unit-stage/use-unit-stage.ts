import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { BIKE_QUERY } from '~/config/routes';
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
 * Keeps the bike a guest picked in the page's address, written as the bikes page links to it, so a
 * reload and the language links stay at it. Next follows `replaceState` without a request. Null
 * until a guest picks: the address is left as it came. An effect, not the pick itself: a pick made
 * before the script came is heard of before Next listens to the history.
 */
function useBikeInAddress(plate: string | null) {
  useEffect(() => {
    if (plate === null) return;
    const address = new URL(window.location.href);
    if (address.searchParams.get(BIKE_QUERY) === plate) return;
    address.searchParams.set(BIKE_QUERY, plate);
    window.history.replaceState(null, '', address);
  }, [plate]);
}

/**
 * The bike on the stage. It starts with the one the server chose, so the first paint already shows
 * it, or with the one in the address: a guest who comes back to the page gets the server's first
 * answer again, and the address has the bike picked since. The picture's change is said once, and
 * only when the picture does change: two red bikes share a photo, and the radio has said which one
 * was chosen.
 */
export function useUnitStage({ units, start, model }: StageView) {
  const asked = useSearchParams().get(BIKE_QUERY);
  // Held: the address changes with every pick, the photo laid first stays.
  const [first] = useState(() => {
    const place = units.findIndex(({ plate }) => plate === asked);
    return place === -1 ? start : place;
  });
  const { bikes, unit, current, picked, choose, near } = useLaidBikes<StageUnit, StageFace>(
    units,
    first,
    model,
  );
  useBikeInAddress(picked && unit ? unit.plate : null);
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
