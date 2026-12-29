import { letterUnits } from '~/lib/format/ring-text';

/** A name longer than this, in Latin capitals, breaks onto two lines where it has a space. */
export const ONE_LINE_UNITS = 14;

/**
 * How wide the shop's name runs, in Latin capitals: its longer line once a long name (more than
 * `oneLine`) is broken into the two most even lines. The stylesheet sets the letters as large as that
 * lets them be.
 */
export function wordmarkUnits(name: string, oneLine: number = ONE_LINE_UNITS): number {
  const whole = letterUnits(name);
  if (whole <= oneLine) return whole;
  const words = name.split(' ');
  const longerLine = (split: number) =>
    Math.max(
      letterUnits(words.slice(0, split).join(' ')),
      letterUnits(words.slice(split).join(' ')),
    );
  return Math.min(whole, ...words.slice(1).map((_, index) => longerLine(index + 1)));
}
