import type { ArticleBody, ArticleInline, ArticleMark } from '@motorent/contracts/article-body';
import { describe, expect, it } from 'vitest';
import { bodyToMarkdown } from './body-to-markdown.js';
import { markdownToBody } from './markdown-to-body.js';

const HREF = 'https://a.com';

interface Piece {
  text: string;
  bold: boolean;
  italic: boolean;
  link: boolean;
}

function inlineOf(piece: Piece): ArticleInline {
  const marks: ArticleMark[] = [];
  if (piece.bold) marks.push({ type: 'bold' });
  if (piece.italic) marks.push({ type: 'italic' });
  if (piece.link) marks.push({ type: 'link', attrs: { href: HREF } });
  return marks.length > 0
    ? { type: 'text', text: piece.text, marks }
    : { type: 'text', text: piece.text };
}

function bodyOf(content: ArticleInline[]): ArticleBody {
  return { type: 'doc', content: [{ type: 'paragraph', content }] };
}

function piecesBody(pieces: readonly Piece[]): ArticleBody {
  return bodyOf(pieces.map(inlineOf));
}

interface Char {
  char: string;
  bold: boolean;
  italic: boolean;
  link: boolean;
}

/**
 * What a save may change and nothing else: whitespace at the ends of the paragraph is dropped;
 * a span of bold (or italic) gives its edge whitespace back (a link that is bold from end to end
 * lies inside the span, its brackets are the edge; a link bold only in part ends the span and holds
 * spans of its own); neighbours with the same marks merge; marks come as bold, italic, link.
 */
function normalize(pieces: readonly Piece[]): ArticleBody {
  let chars: Char[] = pieces.flatMap((piece) =>
    [...piece.text].map((char) => ({ ...piece, char })),
  );
  const space = (item: Char | undefined): boolean => item !== undefined && /\s/.test(item.char);
  while (space(chars[0])) chars = chars.slice(1);
  while (space(chars[chars.length - 1])) chars = chars.slice(0, -1);

  // Split into units: a run of linked characters is one unit, every other character is its own.
  const units: Char[][] = [];
  for (const item of chars) {
    const last = units[units.length - 1];
    if (item.link && last !== undefined && last[0]?.link === true) last.push(item);
    else units.push([item]);
  }
  for (const flag of ['bold', 'italic'] as const) {
    const wholly = (unit: Char[]): boolean => unit.every((item) => item[flag]);
    const strip = (run: (Char | null)[]): void => {
      let from = 0;
      let to = run.length;
      while (from < to && space(run[from] ?? undefined)) (run[from++] as Char)[flag] = false;
      while (to > from && space(run[to - 1] ?? undefined)) (run[--to] as Char)[flag] = false;
    };
    let span: (Char | null)[] = [];
    for (const unit of units) {
      const linked = unit[0]?.link === true;
      if (!linked && unit[0]?.[flag] === true) {
        span.push(...unit);
        continue;
      }
      if (linked && wholly(unit)) {
        // A whole link inside the span: its bracket is then the span's edge, not whitespace.
        span.push(null);
        continue;
      }
      strip(span);
      span = [];
      if (linked) {
        let inner: Char[] = [];
        for (const item of [...unit, undefined]) {
          if (item?.[flag] === true) inner.push(item);
          else {
            strip(inner);
            inner = [];
          }
        }
      }
    }
    strip(span);
  }

  const content: ArticleInline[] = [];
  let current: Piece | null = null;
  for (const item of chars) {
    if (
      current !== null &&
      current.bold === item.bold &&
      current.italic === item.italic &&
      current.link === item.link
    ) {
      current.text += item.char;
    } else {
      current = { text: item.char, bold: item.bold, italic: item.italic, link: item.link };
      content.push(current as unknown as ArticleInline);
    }
  }
  const nodes = content.map((entry) => inlineOf(entry as unknown as Piece));
  return { type: 'doc', content: nodes.length > 0 ? [{ type: 'paragraph', content: nodes }] : [] };
}

describe('the writer keeps marks and text intact', () => {
  it('writes one emphasis span over a link inside it', () => {
    const body = bodyOf([
      { type: 'text', text: 'see ', marks: [{ type: 'italic' }] },
      {
        type: 'text',
        text: 'x',
        marks: [{ type: 'italic' }, { type: 'link', attrs: { href: HREF } }],
      },
      { type: 'text', text: ' more', marks: [{ type: 'italic' }] },
    ]);
    const markdown = bodyToMarkdown(body);
    expect(markdown).toBe(`*see [x](${HREF}) more*\n`);
    expect(markdownToBody(markdown)).toEqual({
      ok: true,
      body: bodyOf([
        {
          type: 'text',
          text: 'see ',
          marks: [{ type: 'italic' }],
        },
        {
          type: 'text',
          text: 'x',
          marks: [{ type: 'italic' }, { type: 'link', attrs: { href: HREF } }],
        },
        { type: 'text', text: ' more', marks: [{ type: 'italic' }] },
      ]),
    });
  });

  it('keeps italic then bold italic apart without touching runs of stars', () => {
    const body = bodyOf([
      { type: 'text', text: 'a', marks: [{ type: 'italic' }] },
      { type: 'text', text: 'b', marks: [{ type: 'bold' }, { type: 'italic' }] },
    ]);
    const markdown = bodyToMarkdown(body);
    expect(markdown).toBe('*a**b***\n');
    expect(markdownToBody(markdown)).toEqual({ ok: true, body });
  });

  it('moves the spaces of an emphasised run outside its markers', () => {
    const body = bodyOf([
      { type: 'text', text: 'x ' },
      { type: 'text', text: ' bold ', marks: [{ type: 'bold' }] },
      { type: 'text', text: ' y' },
    ]);
    expect(bodyToMarkdown(body)).toBe('x  **bold**  y\n');
  });

  it.each([
    ['2 * 3', '2 * 3'],
    ['2 * 3 * 4', '2 * 3 * 4'],
    ['a *b', null],
    ['**', '**'],
  ])('reads `*` beside spaces as text: %s', (markdown, text) => {
    const result = markdownToBody(markdown);
    if (text === null) {
      expect(result).toMatchObject({ ok: false, reason: 'bad-emphasis' });
    } else {
      expect(result).toEqual({
        ok: true,
        body: bodyOf([{ type: 'text', text }]),
      });
    }
  });

  it('drops the whitespace at the ends of a paragraph and of a line, and nothing else', () => {
    const body = bodyOf([
      { type: 'text', text: '  hello  world  ' },
      { type: 'hardBreak' },
      { type: 'text', text: ' b ' },
      { type: 'hardBreak' },
    ]);
    const markdown = bodyToMarkdown(body);
    expect(markdown).toBe('hello  world\\\nb\\\n');
    expect(markdownToBody(markdown)).toEqual({
      ok: true,
      body: bodyOf([
        { type: 'text', text: 'hello  world' },
        { type: 'hardBreak' },
        { type: 'text', text: 'b' },
        { type: 'hardBreak' },
      ]),
    });
  });

  it('does not let a shop value join an emphasis span', () => {
    const body = bodyOf([
      { type: 'text', text: 'a ', marks: [{ type: 'bold' }] },
      { type: 'shopValue', attrs: { key: 'OPENING_HOURS', modelId: null } },
      { type: 'text', text: ' b', marks: [{ type: 'bold' }] },
    ]);
    const markdown = bodyToMarkdown(body);
    expect(markdown).toBe('**a** {{OPENING_HOURS}} **b**\n');
    expect(markdownToBody(markdown)).toEqual({
      ok: true,
      body: bodyOf([
        { type: 'text', text: 'a', marks: [{ type: 'bold' }] },
        { type: 'text', text: ' ' },
        { type: 'shopValue', attrs: { key: 'OPENING_HOURS', modelId: null } },
        { type: 'text', text: ' ' },
        { type: 'text', text: 'b', marks: [{ type: 'bold' }] },
      ]),
    });
  });

  it('round-trips every short paragraph of marked words, up to the allowed changes', () => {
    const words = ['a b', ' b', 'c ', ' '];
    const choices: Piece[] = words.flatMap((text) =>
      [0, 1, 2, 3, 4, 5, 6, 7].map((bits) => ({
        text,
        bold: (bits & 1) !== 0,
        italic: (bits & 2) !== 0,
        link: (bits & 4) !== 0,
      })),
    );
    const sequences: Piece[][] = [];
    for (const first of choices) {
      sequences.push([first]);
      for (const second of choices) {
        sequences.push([first, second]);
        for (const third of choices) sequences.push([first, second, third]);
      }
    }
    expect(sequences).toHaveLength(32 + 32 ** 2 + 32 ** 3);

    const failures: string[] = [];
    for (const pieces of sequences) {
      const markdown = bodyToMarkdown(piecesBody(pieces));
      const result = markdownToBody(markdown);
      const expected = normalize(pieces);
      const again = result.ok ? bodyToMarkdown(result.body) : null;
      if (
        !result.ok ||
        JSON.stringify(result.body) !== JSON.stringify(expected) ||
        again !== markdown
      ) {
        failures.push(`${JSON.stringify(pieces)} -> ${JSON.stringify(markdown)}`);
        if (failures.length >= 5) break;
      }
    }
    expect(failures).toEqual([]);
  }, 180_000);
});
