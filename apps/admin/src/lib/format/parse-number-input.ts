/** More digits than this lose precision as a JavaScript number (2^53 has 16). */
export const MAX_INPUT_DIGITS = 15;

export interface NumberInput {
  /** Digits before the decimal mark. */
  integer: string;
  /** Digits after the decimal mark: '' right after the mark is typed, null when there is none. */
  fraction: string | null;
  value: number | null;
}

const NON_DIGITS = /\D/g;

/**
 * Reads what was typed or pasted into a number field. Only digits count, so a sign, spaces, grouping
 * dots or a currency sign are dropped: the result is never negative. With `fractionDigits` > 0, the
 * last "," or "." is the decimal mark (phones offer either) and decimals past `fractionDigits` are cut.
 */
export function parseNumberInput(text: string, fractionDigits: number): NumberInput {
  let integerText = text;
  let fraction: string | null = null;
  if (fractionDigits > 0) {
    const mark = Math.max(text.lastIndexOf(','), text.lastIndexOf('.'));
    if (mark >= 0) {
      integerText = text.slice(0, mark);
      fraction = text
        .slice(mark + 1)
        .replace(NON_DIGITS, '')
        .slice(0, fractionDigits);
    }
  }
  const integer = integerText.replace(NON_DIGITS, '').slice(0, MAX_INPUT_DIGITS);
  if (integer === '' && fraction === null) return { integer, fraction, value: null };
  const whole = integer === '' ? '0' : integer;
  const value = Number(fraction ? `${whole}.${fraction}` : whole);
  return { integer, fraction, value };
}
