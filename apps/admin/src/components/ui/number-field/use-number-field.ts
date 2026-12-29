import { useCallback, useLayoutEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { useLocale } from 'use-intl';
import { parseNumberInput, type NumberInput } from '~/lib/format/parse-number-input';

export interface UseNumberFieldOptions {
  value: number | null;
  onChange: (value: number | null) => void;
  fractionDigits: number;
  grouping: boolean;
}

/** How many digits (and decimal marks) come before `end`: what the caret sits after. */
function countKept(text: string, end: number, withMark: boolean): number {
  const kept = withMark ? /[\d.,]/ : /\d/;
  return [...text.slice(0, end)].filter((char) => kept.test(char)).length;
}

/** The position in `text` just after its `count`-th digit or mark. */
function positionAfter(text: string, count: number, withMark: boolean, mark: string): number {
  if (count === 0) return 0;
  let seen = 0;
  for (let i = 0; i < text.length; i += 1) {
    const char = text.charAt(i);
    if (/\d/.test(char) || (withMark && char === mark)) seen += 1;
    if (seen === count) return i + 1;
  }
  return text.length;
}

/**
 * State of a number field: shows the value in the shop's locale while it is typed (grouped digits for
 * whole numbers, the local decimal mark otherwise), keeps the caret where it was, and reports the
 * number, or null when the field is empty.
 */
export function useNumberField({
  value,
  onChange,
  fractionDigits,
  grouping,
}: UseNumberFieldOptions) {
  const locale = useLocale();
  const withMark = fractionDigits > 0;
  const { formatter, decimalMark } = useMemo(
    () => ({
      // Decimal numbers are not grouped, so the last mark in the field is always the decimal one.
      formatter: new Intl.NumberFormat(locale, {
        maximumFractionDigits: fractionDigits,
        useGrouping: grouping && !withMark,
      }),
      decimalMark:
        new Intl.NumberFormat(locale).formatToParts(1.5).find((part) => part.type === 'decimal')
          ?.value ?? '.',
    }),
    [locale, fractionDigits, withMark, grouping],
  );
  const toText = useCallback(
    (next: number | null) => (next === null ? '' : formatter.format(next)),
    [formatter],
  );
  const display = (input: NumberInput) => {
    if (input.value === null) return '';
    const whole = formatter.format(Number(input.integer === '' ? '0' : input.integer));
    return input.fraction === null ? whole : `${whole}${decimalMark}${input.fraction}`;
  };

  const [shown, setShown] = useState(() => ({ value, text: toText(value) }));
  // A value set from outside (loaded, reset): show it as the locale writes it.
  if (!Object.is(shown.value, value)) setShown({ value, text: toText(value) });

  // Where the caret goes once the reformatted text is on screen.
  const caret = useRef<{ input: HTMLInputElement; position: number } | null>(null);
  useLayoutEffect(() => {
    const pending = caret.current;
    if (!pending) return;
    caret.current = null;
    const { input, position } = pending;
    if (input.ownerDocument.activeElement === input) input.setSelectionRange(position, position);
  });

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const raw = event.target.value;
    const parsed = parseNumberInput(raw, fractionDigits);
    const text = display(parsed);
    const kept = countKept(raw, event.target.selectionStart ?? raw.length, withMark);
    caret.current = {
      input: event.target,
      position: positionAfter(text, kept, withMark, decimalMark),
    };
    setShown({ value: parsed.value, text });
    onChange(parsed.value);
  };

  return {
    text: shown.text,
    handleChange,
    inputMode: withMark ? ('decimal' as const) : ('numeric' as const),
  };
}
