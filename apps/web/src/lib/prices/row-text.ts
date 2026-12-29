import { formatVnd } from '~/lib/format/money';
import { writeEstimate, type EstimateFormat } from '~/lib/format/estimate-text';
import { writeDays, type DayText } from './day-text';

/** The sentences of a row, with these names in braces where its values go. */
export interface RowWords {
  total: DayText;
  totalEstimate: DayText;
  /** For days the shop has no price for. */
  askTotal: DayText;
  ask: string;
}

export const ROW_VALUES = { bike: '{bike}', price: '{price}', estimate: '{estimate}' } as const;

export interface RowText {
  /** The small line by the bike's name: the estimate, or the words to ask; null without either. */
  line: string | null;
  /** The whole row for a screen reader: "Honda Lead: 600.000 ₫, ≈ US$23, for 4 days". */
  sentence: string;
}

/** What a row of the sign says about `totalVnd` for `days` days. */
export function rowText(
  bike: string,
  totalVnd: number | null,
  days: number,
  words: RowWords,
  format: EstimateFormat | null,
): RowText {
  if (totalVnd === null) {
    return { line: words.ask, sentence: fill(writeDays(words.askTotal, days), { bike }) };
  }
  const price = formatVnd(totalVnd);
  if (format === null) {
    return { line: null, sentence: fill(writeDays(words.total, days), { bike, price }) };
  }
  const estimate = writeEstimate(totalVnd, format);
  return {
    line: estimate,
    sentence: fill(writeDays(words.totalEstimate, days), { bike, price, estimate }),
  };
}

function fill(text: string, values: Partial<Record<keyof typeof ROW_VALUES, string>>): string {
  return text.replace(/\{(bike|price|estimate)\}/g, (_, name: keyof typeof ROW_VALUES) =>
    String(values[name]),
  );
}
