/** The most chips on an open poster and on a card, the chip for the rest among them. */
export const WIDE_CHIPS = 5;
/** The same on a narrow poster. */
export const NARROW_CHIPS = 4;

/**
 * Which bikes, by their place in the list, get a chip of their own: all while they fit, else as
 * many as leave the last place to the rest. The bike in the poster (`kept`) always has its chip.
 * `total` is given when `places` is already a part of the list.
 */
export function chipsShown(
  places: readonly number[],
  max: number,
  kept: number,
  total = places.length,
): number[] {
  if (total <= max) return [...places];
  const head = places.slice(0, max - 1);
  return head.includes(kept) ? head : [...head.slice(0, -1), kept];
}

/** How many bikes the last chip stands for; 0 when each bike has its own. */
export const restCount = (total: number, max: number): number =>
  total <= max ? 0 : total - (max - 1);
