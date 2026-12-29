/**
 * A text for any number of days, for a client component: the server writes it from the messages, and
 * the browser only puts the number in. It takes no translator, and no messages of the page, to the
 * browser. No language of the site has more than two forms between 1 and 90 days: one, and many.
 */
export interface DayText {
  one: string;
  /** The words before and after the number; one text when the number is not in it. */
  many: string | [before: string, after: string];
}

/** Two numbers of days with no digit in the same place, so that only the number tells them apart. */
const SAMPLE_DAYS = 20;
const OTHER_SAMPLE_DAYS = 31;

/** Takes apart what `write` writes: a message, or a link that carries one. */
export function dayText(write: (days: number) => string): DayText {
  const one = write(1);
  const sample = write(SAMPLE_DAYS);
  const other = write(OTHER_SAMPLE_DAYS);
  if (sample === other) return { one, many: sample };
  let start = 0;
  while (sample[start] === other[start]) start += 1;
  const digits = String(SAMPLE_DAYS).length;
  return { one, many: [sample.slice(0, start), sample.slice(start + digits)] };
}

export function writeDays({ one, many }: DayText, days: number): string {
  if (days === 1) return one;
  return typeof many === 'string' ? many : many.join(String(days));
}
