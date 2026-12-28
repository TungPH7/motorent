/** How many letters fit once round the ring chat button at its drawn size, in Latin capitals. */
export const RING_TEXT_UNITS = 40;
/** A Chinese, Japanese or Korean letter (or a full-width one) takes about one and a half. */
const WIDE_LETTER_UNITS = 1.5;
const WIDE_LETTER =
  /[\u1100-\u115f\u2e80-\u303e\u3041-\u33ff\u3400-\u4dbf\u4e00-\u9fff\ua960-\ua97f\uac00-\ud7af\uf900-\ufaff\ufe30-\ufe4f\uff00-\uff60\uffe0-\uffe6]/u;
/** What closes each copy of the label round the ring, unless the caller gives its own. */
const SEPARATOR = ' · ';

/**
 * How wide a text runs, in Latin capitals: one for each letter, one and a half for a Chinese,
 * Japanese or Korean one.
 */
export function letterUnits(text: string): number {
  return [...text].reduce(
    (sum, letter) => sum + (WIDE_LETTER.test(letter) ? WIDE_LETTER_UNITS : 1),
    0,
  );
}

/**
 * A ring's running text (the ring chat button's, a stamp's): the label in capitals (as the page's
 * language writes them), each copy closed by the separator, repeated as many whole times as fit
 * round the ring (`units` Latin capitals), at least once.
 */
export function ringText(
  label: string,
  languageTag: string,
  { units = RING_TEXT_UNITS, separator = SEPARATOR }: { units?: number; separator?: string } = {},
): string {
  const copy = `${label.toLocaleUpperCase(languageTag)}${separator}`;
  return copy.repeat(Math.max(1, Math.floor(units / letterUnits(copy))));
}
