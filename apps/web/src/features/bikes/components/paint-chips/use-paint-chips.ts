import { useEffect, useId, useRef, type RefObject } from 'react';
import { chipsShown, NARROW_CHIPS, WIDE_CHIPS } from './chip-layout';

export interface PaintChipsState {
  groupRef: RefObject<HTMLFieldSetElement | null>;
  /** The radios' name, one for each group of the page. */
  name: string;
  /** The bikes with a chip of their own, by their place, and whether a narrow poster shows it. */
  shown: { place: number; wideOnly: boolean }[];
}

/**
 * The radios of one poster. A guest may choose before the page's script comes, and a browser may
 * bring an earlier choice back with the page: React hears of neither, so once it has taken over it
 * asks the radios which one is chosen.
 */
export function usePaintChips(
  count: number,
  first: number,
  current: number,
  chosen: string | null,
  onChoose: (key: string) => void,
): PaintChipsState {
  const groupRef = useRef<HTMLFieldSetElement>(null);
  const name = useId();

  useEffect(() => {
    const checked = groupRef.current?.querySelector<HTMLInputElement>('input:checked')?.value;
    if (checked !== undefined && checked !== chosen) onChoose(checked);
  }, [chosen, onChoose]);

  // The open poster's chips never change places; a narrow one makes room for the bike it shows.
  const wide = chipsShown([...Array(count).keys()], WIDE_CHIPS, first);
  const narrow = new Set(chipsShown(wide, NARROW_CHIPS, current, count));
  return {
    groupRef,
    name,
    shown: wide.map((place) => ({ place, wideOnly: !narrow.has(place) })),
  };
}
