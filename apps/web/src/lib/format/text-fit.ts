import { letterUnits } from './ring-text';

/**
 * A line of SVG text that must stay inside its object: its size in the object's drawing box, and
 * how many Latin capitals fit at that size. A longer line is set smaller, never squeezed.
 */
export interface TextFit {
  size: number;
  units: number;
}

/** The font size that keeps `text` within its fit. */
export function fittedSize(text: string, { size, units }: TextFit): number {
  return size * Math.min(1, units / Math.max(1, letterUnits(text)));
}

/** The advance of each Latin capital of Google Sans Flex at its heaviest weight (900), in em. */
const CAPITAL_EM: Readonly<Record<string, number>> = {
  A: 0.725,
  B: 0.676,
  C: 0.695,
  D: 0.738,
  E: 0.624,
  F: 0.581,
  G: 0.787,
  H: 0.781,
  I: 0.348,
  J: 0.593,
  K: 0.736,
  L: 0.589,
  M: 1.004,
  N: 0.767,
  O: 0.807,
  P: 0.671,
  Q: 0.807,
  R: 0.706,
  S: 0.621,
  T: 0.616,
  U: 0.714,
  V: 0.724,
  W: 1.046,
  X: 0.741,
  Y: 0.72,
  Z: 0.619,
  Đ: 0.738,
  ' ': 0.216,
};
/** A Chinese, Japanese or Korean letter fills its square; any other mark is taken as wide. */
const OTHER_EM = 1;
const MARKS = /\p{M}/gu;
/** A size in a drawing is written with one decimal. */
const SIZE_STEPS = 10;

/** How wide a line in heavy capitals runs without letter spacing, in em; accents add nothing. */
export function heavyCapitalsEm(text: string): number {
  return [...text.normalize('NFD').replace(MARKS, '').normalize('NFC')].reduce(
    (sum, letter) => sum + (CAPITAL_EM[letter] ?? OTHER_EM),
    0,
  );
}

/** A line in heavy capitals set with letter spacing, which must also stay within a width. */
export interface SpacedFit extends TextFit {
  /** Between two letters, in the drawing's units, at any size. */
  spacing: number;
  /** The most the line may take, spacing included, in the drawing's units. */
  width: number;
}

/** The font size that keeps `text` within its fit and, its letter spacing included, its width. */
export function fittedSpacedSize(text: string, { spacing, width, ...fit }: SpacedFit): number {
  const room = width - spacing * Math.max(0, [...text].length - 1);
  const widest = Math.floor((room / heavyCapitalsEm(text)) * SIZE_STEPS) / SIZE_STEPS;
  return Math.min(fittedSize(text, fit), widest);
}
