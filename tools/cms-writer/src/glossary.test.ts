import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ARTICLE_TAB_ORDER } from '@motorent/contracts/articles';
import { describe, expect, it } from 'vitest';

/** The glossary the writer agent follows, at the root of the repository. */
const GLOSSARY_PATH = fileURLToPath(
  new URL('../../../docs/cms/bang-thuat-ngu.md', import.meta.url),
);
/** The headings of the glossary's sections, as the file writes them. */
const TERMS_HEADING = '## Bảng thuật ngữ';
const KEYWORDS_HEADING = '## Từ khóa SEO';
const SECTION_PREFIX = '## ';
const TABLE_PREFIX = '|';
const SEPARATOR_CELL = /^:?-+:?$/;
/** Secondary keywords share one cell, separated by semicolons. */
const KEYWORD_SEPARATOR = ';';
/** The keyword table: the language, its main keyword, its secondary keywords. */
const KEYWORD_COLUMNS = 3;

interface Table {
  header: string[];
  rows: string[][];
}

const normalized = (text: string): string => text.normalize('NFC').trim();

function cellsOf(line: string): string[] {
  const inner = line.trim().slice(TABLE_PREFIX.length);
  const cells = inner.endsWith(TABLE_PREFIX) ? inner.slice(0, -TABLE_PREFIX.length) : inner;
  return cells.split(TABLE_PREFIX).map(normalized);
}

/** The first table of the section under `heading`: a header row, a separator row, then rows. */
function tableUnder(markdown: string, heading: string): Table {
  const lines = markdown.split(/\r?\n/);
  const start = lines.findIndex((line) => normalized(line) === normalized(heading));
  if (start === -1) throw new Error(`The glossary has no section "${heading}"`);
  const next = lines.findIndex((line, index) => index > start && line.startsWith(SECTION_PREFIX));
  const section = lines.slice(start + 1, next === -1 ? lines.length : next);
  const first = section.findIndex((line) => line.trim().startsWith(TABLE_PREFIX));
  if (first === -1) throw new Error(`The section "${heading}" has no table`);
  const tableLines: string[] = [];
  for (const line of section.slice(first)) {
    if (!line.trim().startsWith(TABLE_PREFIX)) break;
    tableLines.push(line);
  }
  const [header, separator, ...rows] = tableLines.map(cellsOf);
  if (header === undefined || separator === undefined) {
    throw new Error(`The table of "${heading}" has no header`);
  }
  if (!separator.every((cell) => SEPARATOR_CELL.test(cell))) {
    throw new Error(`The table of "${heading}" has no separator row under its header`);
  }
  return { header, rows };
}

describe('the glossary of the writer agent', () => {
  const glossary = readFileSync(GLOSSARY_PATH, 'utf8');

  it('has one column per site language, in the order of the article tabs', () => {
    expect(tableUnder(glossary, TERMS_HEADING).header).toEqual([...ARTICLE_TAB_ORDER]);
  });

  it('fills every language of every term', () => {
    const { rows } = tableUnder(glossary, TERMS_HEADING);
    expect(rows.length).toBeGreaterThan(0);
    const incomplete = rows.filter(
      (row) => row.length !== ARTICLE_TAB_ORDER.length || row.some((cell) => cell === ''),
    );
    expect(incomplete).toEqual([]);
  });

  it('gives every language a main SEO keyword and secondary ones', () => {
    const { header, rows } = tableUnder(glossary, KEYWORDS_HEADING);
    expect(header).toHaveLength(KEYWORD_COLUMNS);
    expect(rows.filter((row) => row.length !== KEYWORD_COLUMNS)).toEqual([]);
    expect(rows.map(([locale]) => locale)).toEqual([...ARTICLE_TAB_ORDER]);
    for (const [locale = '', main = '', secondary = ''] of rows) {
      // An empty cell splits into one empty keyword, so it fails here too.
      const others = secondary.split(KEYWORD_SEPARATOR).map(normalized);
      expect(main, `main keyword of ${locale}`).not.toBe('');
      expect(
        others.every((keyword) => keyword !== ''),
        `secondary keywords of ${locale}`,
      ).toBe(true);
    }
  });
});
