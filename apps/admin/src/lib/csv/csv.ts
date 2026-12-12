/** A cell of a CSV export: text, a number, or nothing. */
export type CsvCell = string | number | null;

/** Excel runs a cell starting with these as a formula: such text is kept as text with a quote. */
const FORMULA_START = /^[=+\-@\t\r]/;
const NEEDS_QUOTES = /[",\r\n]/;
const LINE_END = '\r\n';

function cellOf(value: CsvCell): string {
  if (value === null) return '';
  if (typeof value === 'number') return value.toString();
  const text = FORMULA_START.test(value) ? `'${value}` : value;
  return NEEDS_QUOTES.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

/** RFC 4180 text: a header line, then one line per row, each ending in CRLF. */
export function toCsv(header: readonly string[], rows: readonly (readonly CsvCell[])[]): string {
  return [header, ...rows].map((row) => row.map(cellOf).join(',') + LINE_END).join('');
}
