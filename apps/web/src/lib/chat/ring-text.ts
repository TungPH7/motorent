/** How many letters fit once round the ring chat button at its drawn size, in Latin capitals. */
export const RING_TEXT_UNITS = 40;
/** A Chinese, Japanese or Korean letter (or a full-width one) takes about one and a half. */
const WIDE_LETTER_UNITS = 1.5;
const WIDE_LETTER =
  /[\u1100-\u115f\u2e80-\u303e\u3041-\u33ff\u3400-\u4dbf\u4e00-\u9fff\ua960-\ua97f\uac00-\ud7af\uf900-\ufaff\ufe30-\ufe4f\uff00-\uff60\uffe0-\uffe6]/u;
/** What closes each copy of the label round the ring. */
const SEPARATOR = ' · ';

/**
 * The ring chat button's running text: the label in capitals (as the page's language writes them),
 * each copy closed by a dot, repeated as many whole times as fit round the ring, at least once.
 */
export function ringText(label: string, languageTag: string): string {
  const copy = `${label.toLocaleUpperCase(languageTag)}${SEPARATOR}`;
  const units = [...copy].reduce(
    (sum, letter) => sum + (WIDE_LETTER.test(letter) ? WIDE_LETTER_UNITS : 1),
    0,
  );
  return copy.repeat(Math.max(1, Math.floor(RING_TEXT_UNITS / units)));
}
