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
/** The advance of its small letters, digits and marks at the same weight, in em. */
const SMALL_EM: Readonly<Record<string, number>> = {
  a: 0.622,
  b: 0.678,
  c: 0.591,
  d: 0.675,
  e: 0.6,
  f: 0.384,
  g: 0.674,
  h: 0.663,
  i: 0.324,
  j: 0.328,
  k: 0.651,
  l: 0.322,
  m: 1.004,
  n: 0.663,
  o: 0.638,
  ơ: 0.677,
  p: 0.678,
  q: 0.675,
  r: 0.478,
  s: 0.543,
  t: 0.41,
  u: 0.663,
  ư: 0.728,
  v: 0.607,
  w: 0.843,
  x: 0.588,
  y: 0.597,
  z: 0.53,
  đ: 0.676,
  0: 0.672,
  1: 0.463,
  2: 0.597,
  3: 0.594,
  4: 0.629,
  5: 0.605,
  6: 0.62,
  7: 0.543,
  8: 0.617,
  9: 0.62,
  '-': 0.378,
  '’': 0.31,
  ',': 0.31,
  '.': 0.31,
  ':': 0.31,
  '!': 0.385,
  '?': 0.611,
  '\u00a0': 0.216,
  '\u202f': 0.109,
  '\u2011': 0.333,
};
/** A Chinese, Japanese or Korean letter fills its square; any other mark is taken as wide. */
const OTHER_EM = 1;
const MARKS = /\p{M}/gu;
/** A size in a drawing is written with one decimal. */
const SIZE_STEPS = 10;

/** The letters of a text without their accents, which add nothing to its width. */
const plainLetters = (text: string) => [
  ...text.normalize('NFD').replace(MARKS, '').normalize('NFC'),
];
/** The horn of a small ơ and ư does add to it, unlike a capital's. */
const MARKS_BUT_HORN = /(?<![ou])\u031b|(?!\u031b)\p{M}/gu;
const hornedLetters = (text: string) => [
  ...text.normalize('NFD').replace(MARKS_BUT_HORN, '').normalize('NFC'),
];

/** How wide a line in heavy capitals runs without letter spacing, in em; accents add nothing. */
export function heavyCapitalsEm(text: string): number {
  return plainLetters(text).reduce((sum, letter) => sum + (CAPITAL_EM[letter] ?? OTHER_EM), 0);
}

/** How wide a line of a heavy title runs without letter spacing, in em. */
export function heavyTextEm(text: string): number {
  return hornedLetters(text).reduce(
    (sum, letter) => sum + (CAPITAL_EM[letter] ?? SMALL_EM[letter] ?? OTHER_EM),
    0,
  );
}

/** Where a line of a title may end: at a space, unless it is one that does not break, or a hyphen. */
const BREAKS = /[^\S\u00a0\u202f]+|(?<=-)/;

/** The parts of a title no line may break; a hyphen ends its part. */
export function unbrokenParts(text: string): string[] {
  return text.trim().split(BREAKS);
}

/** The widest word of a heavy title: the least a line of it must hold. A hyphen ends a line too. */
export function widestWord(text: string): string {
  return unbrokenParts(text).reduce(
    (widest, word) => (heavyTextEm(word) > heavyTextEm(widest) ? word : widest),
    '',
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
