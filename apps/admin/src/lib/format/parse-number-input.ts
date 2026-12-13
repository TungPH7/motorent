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

/** A grouping mark never follows more than this many digits. */
const GROUP_DIGITS = 3;
const MARKS = /[.,]/g;

/** Where each "," or "." sits in `text`. */
function markPositions(text: string): number[] {
  return [...text.matchAll(MARKS)].map((match) => match.index);
}

/**
 * The text without a trailing decimal part that a whole amount cannot have: "150.000,00 đ" and
 * "150,000.00" (both kinds of mark, the last followed by 1–2 digits) or "150000.5" (one mark after
 * more digits than a group holds). "150.00", left by deleting a digit of "150.000", stays whole.
 */
function withoutCents(text: string): string {
  const cents = /[.,](\d{1,2})\D*$/.exec(text);
  if (cents === null) return text;
  const before = text.slice(0, cents.index);
  const mark = text.charAt(cents.index);
  const otherMark = mark === '.' ? ',' : '.';
  const mixed = before.includes(otherMark);
  const single = markPositions(before).length === 0;
  const longWhole = before.replace(NON_DIGITS, '').length > GROUP_DIGITS;
  return mixed || (single && longWhole) ? before : text;
}

/**
 * A mark typed after the decimals ("3,4,") is a slip: the earlier mark stays the decimal one. After
 * a group of three digits ("1.234,") the new mark is the decimal mark being typed.
 */
function withoutStrayMark(text: string): string {
  const marks = markPositions(text);
  const last = marks.at(-1);
  const previous = marks.at(-2);
  if (last === undefined || previous === undefined || /\d/.test(text.slice(last + 1))) return text;
  const between = text.slice(previous + 1, last).replace(NON_DIGITS, '').length;
  return between > 0 && between < GROUP_DIGITS ? text.slice(0, last) : text;
}

/**
 * Reads what was typed or pasted into a number field. Only digits count, so a sign, spaces, grouping
 * dots or a currency sign are dropped: the result is never negative. With `fractionDigits` > 0, the
 * last "," or "." is the decimal mark (phones offer either) and decimals past `fractionDigits` are cut;
 * a mark typed after the decimals is ignored. A whole number drops the cents of a pasted amount.
 */
export function parseNumberInput(input: string, fractionDigits: number): NumberInput {
  const text = fractionDigits > 0 ? withoutStrayMark(input) : withoutCents(input);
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
