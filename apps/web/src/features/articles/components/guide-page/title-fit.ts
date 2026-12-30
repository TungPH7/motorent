import { letterUnits } from '~/lib/format/ring-text';
import { heavyTextEm, unbrokenParts, widestWord } from '~/lib/format/text-fit';

/** The length of the drawn title ("Hai Van Pass, the easy way"), in Latin letters. */
const DRAWN_UNITS = 30;

/** Letters of the device's own faces, before and after the brand face comes. */
const DEVICE_LETTERS = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;

/** The title's drawn sizes (guide-tokens.module.css) in the columns it stands in, in pixels: phones
 * 390 and 412 wide, and the wide sheet, where size and column shrink together. The test compares
 * them with the tokens. */
export const PLACES = {
  cover: [
    { size: 58, column: 322 },
    { size: 58, column: 344 },
    { size: 148, column: 1200 },
  ],
  plain: [
    { size: 74, column: 322 },
    { size: 74, column: 344 },
    { size: 212, column: 1200 },
  ],
};
type Place = (typeof PLACES)['cover'][number];

/** The room between two words and the letters' spacing (paper-tokens.module.css), in em. */
export const SPACE_EM = 0.03;
export const TRACKING_EM = -0.045;
/** The room the twin of a headline leaves in each line (paper-tokens.module.css, steady.tsx), in em. */
export const STEADY_ROOM_EM = 0.15;
/** How much wider or narrower the face that stands in for the brand one may run. */
const FACE_SPREAD = 0.025;
/** How far down a size is looked for, and in what steps. */
const LEAST = 0.88;
const STEP = 0.01;

const wordEm = (word: string) => heavyTextEm(word) + [...word].length * TRACKING_EM;

/** The lines a title breaks into, a letter `spread` times as wide as the brand face's. */
function lines(parts: readonly string[], size: number, column: number, spread: number): number {
  const space = heavyTextEm(' ') + SPACE_EM + TRACKING_EM;
  let count = 1;
  let filled = 0;
  let room = 0;
  for (const part of parts) {
    const width = wordEm(part) * size * spread;
    const next = filled + room + width;
    if (next > column && filled > 0) count += 1;
    filled = next > column ? width : next;
    room = part.endsWith('-') ? 0 : space * size * spread;
  }
  return count;
}

/**
 * The share of its drawn size a guide's title is set at; undefined at that size. A letter takes room
 * both ways, so a title twice as long at the root of a half fills the same part of the page: the
 * first words of the guide stay in sight. Where a line then has only a hair of room, the title is a
 * little smaller again: the face that stands in while the brand face loads would need a line more,
 * and the page would keep that line empty.
 */
export function titleFit(title: string, hasCover: boolean): number | undefined {
  const drawn = Math.min(1, Math.sqrt(DRAWN_UNITS / letterUnits(title)));
  let best = { fit: drawn, steady: 0 };
  if (!DEVICE_LETTERS.test(title)) {
    const parts = unbrokenParts(title);
    const widest = heavyTextEm(widestWord(title));
    const isSteady = ({ size, column }: Place, fit: number) => {
      const fitted = Math.min(size * fit, column / widest);
      return (
        lines(parts, fitted, column, 1 - FACE_SPREAD) ===
        lines(parts, fitted, column - STEADY_ROOM_EM * fitted, 1 + FACE_SPREAD)
      );
    };
    const places = PLACES[hasCover ? 'cover' : 'plain'];
    for (let fit = drawn; fit >= drawn * LEAST; fit -= STEP) {
      const steady = places.filter((place) => isSteady(place, fit)).length;
      if (steady > best.steady) best = { fit, steady };
    }
  }
  return best.fit === 1 ? undefined : Number(best.fit.toFixed(3));
}
