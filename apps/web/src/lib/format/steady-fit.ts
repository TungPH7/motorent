import { heavyTextEm, unbrokenParts, widestWord } from './text-fit';
import type { TitleFace } from './title-faces';

/** Where a heavy title stands: its drawn size and the width of its lines, in the same pixels. */
export interface TitleSpot {
  size: number;
  column: number;
  /** Between two letters, in em. */
  tracking: number;
  /** What stands round the words in each line, in em. */
  inset?: number | undefined;
  /** The width its widest word is fitted to, where that is not the column. */
  wordColumn?: number | undefined;
}

export interface SteadyFitOptions {
  /** The spots one size serves, the one that counts most first. */
  spots: readonly TitleSpot[];
  faces: readonly TitleFace[];
  /** Between two words, in em, on top of the space itself. */
  wordSpace: number;
  /** The share of the drawn size it would otherwise have. */
  from?: number;
  /** The least it may become, as a share of `from`. */
  least: number;
}

/** Letters of the device's own faces, before and after the brand face comes. */
const DEVICE_LETTERS = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;
const STEP = 0.01;

/** The lines a title breaks into in one face. */
function linesIn(
  { textEm, stretch }: TitleFace,
  parts: readonly string[],
  size: number,
  { column, tracking, inset = 0 }: TitleSpot,
  wordSpace: number,
): number {
  const em = size * stretch;
  const line = column - inset * size;
  const space = (textEm(' ') + wordSpace + tracking) * em;
  let count = 1;
  let filled = 0;
  let room = 0;
  for (const part of parts) {
    const width = (textEm(part) + [...part].length * tracking) * em;
    const next = filled + room + width;
    if (next > line && filled > 0) count += 1;
    filled = next > line ? width : next;
    room = part.endsWith('-') ? 0 : space;
  }
  return count;
}

/**
 * The largest share of a title's drawn size at which every face breaks it into as many lines, so that
 * nothing under it moves when the brand face takes the place of the device's. Its size must follow its
 * column: then one spot stands for every width of the page. Where no size is steady in all the spots,
 * the last ones are given up first; where none is steady at all, the title keeps its size.
 */
export function steadyFit(
  title: string,
  { spots, faces, wordSpace, from = 1, least }: SteadyFitOptions,
): number {
  if (DEVICE_LETTERS.test(title)) return from;
  const parts = unbrokenParts(title);
  const widest = heavyTextEm(widestWord(title));
  const isSteady = (spot: TitleSpot, fit: number) => {
    const size = Math.min(spot.size * fit, (spot.wordColumn ?? spot.column) / widest);
    const counts = faces.map((face) => linesIn(face, parts, size, spot, wordSpace));
    return counts.every((count) => count === counts[0]);
  };
  for (let kept = spots.length; kept > 0; kept -= 1) {
    const wanted = spots.slice(0, kept);
    for (let fit = from; fit >= from * least; fit -= STEP) {
      if (wanted.every((spot) => isSteady(spot, fit))) return fit;
    }
  }
  return from;
}
