import { useId, useState, type RefObject } from 'react';
import { chipsShown, NARROW_CHIPS, WIDE_CHIPS } from './chip-layout';
import { useEarlyChoice } from './use-early-choice';

export interface PaintChipsState {
  groupRef: RefObject<HTMLFieldSetElement | null>;
  /** The radios' name, one for each group of the page. */
  name: string;
  /** The bikes with a chip of their own, by their place, and whether a narrow poster shows it. */
  shown: { place: number; wideOnly: boolean }[];
}

/** The radios of one poster. */
export function usePaintChips(
  count: number,
  first: number,
  current: number,
  chosen: string | null,
  onChoose: (key: string) => void,
): PaintChipsState {
  const groupRef = useEarlyChoice(chosen, onChoose);
  const name = useId();

  // The open poster's chips never change places. A narrow one has fewer, the bike it shows among
  // them; they change only for a bike without a chip there, which is chosen where there are more
  // (on the open poster or a card), so on a narrow poster none goes away under the guest's hand.
  const [kept, setKept] = useState(current);
  const wide = chipsShown([...Array(count).keys()], WIDE_CHIPS, first);
  const inNarrow = (place: number) => chipsShown(wide, NARROW_CHIPS, place, count);
  const keeps = inNarrow(kept).includes(current);
  if (!keeps) setKept(current);
  const narrow = new Set(inNarrow(keeps ? kept : current));
  return {
    groupRef,
    name,
    shown: wide.map((place) => ({ place, wideOnly: !narrow.has(place) })),
  };
}
