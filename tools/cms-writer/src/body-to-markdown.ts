import type {
  ArticleBlock,
  ArticleBody,
  ArticleInline,
  ArticleList,
} from '@motorent/contracts/article-body';
import { shopValueId } from '@motorent/contracts/shop-values';
import { youtubeWatchUrl } from '@motorent/contracts/youtube';
import {
  BOLD_MARKER,
  BULLET_MARKER,
  CALLOUT_TONES,
  CHAT_DIRECTIVE,
  HARD_BREAK_MARKER,
  HEADING_MARKER,
  IMAGE_FIELD_SEPARATOR,
  IMAGE_PREFIX,
  IMAGE_SUFFIX,
  ITALIC_MARKER,
  LIST_INDENT,
  MAP_DIRECTIVE,
  QUOTE_MARKER,
  SHOP_VALUE_CLOSE,
  SHOP_VALUE_OPEN,
  VIDEO_DIRECTIVE,
} from './markdown-syntax.js';

/** Characters that mean something inside a line of text. */
const TEXT_SPECIAL = /[\\*[\]{<]/g;
const HREF_SPECIAL = /[\\()]/g;
const IMAGE_SPECIAL = /[\\|>]/g;
/** Lines that would read as a block start; the first character (or the dot) gets a backslash. */
const LINE_START = /^(?:#|>|\||::|- |-{3,}$|_{3,}$|`{3}|~{3}|\d+\. )/;

function escapeWith(text: string, special: RegExp): string {
  return text.replace(special, (char) => `\\${char}`);
}

/** Puts a backslash before whatever would make this line start a block. */
function escapeLineStart(line: string): string {
  if (!LINE_START.test(line)) return line;
  const digits = /^\d+/.exec(line)?.[0];
  return digits === undefined ? `\\${line}` : `${digits}\\${line.slice(digits.length)}`;
}

/** One character of a line with the marks it carries, or a shop value (which carries none). */
type Cell =
  | { kind: 'char'; char: string; bold: boolean; italic: boolean; href: string | null }
  | { kind: 'value'; text: string };
type CharCell = Extract<Cell, { kind: 'char' }>;
type Emphasis = 'bold' | 'italic';
interface Flags {
  bold: boolean;
  italic: boolean;
}

/** Cells of one link: consecutive characters with the same href. */
type Element = { kind: 'cell'; cell: Cell } | { kind: 'link'; href: string; cells: CharCell[] };

const EMPHASIS: readonly Emphasis[] = ['bold', 'italic'];
const isSpace = (cell: Cell): boolean => cell.kind === 'char' && /\s/.test(cell.char);

function cellsOf(nodes: readonly ArticleInline[]): Cell[][] {
  const lines: Cell[][] = [[]];
  for (const node of nodes) {
    const line = lines[lines.length - 1] as Cell[];
    if (node.type === 'hardBreak') {
      lines.push([]);
    } else if (node.type === 'shopValue') {
      line.push({
        kind: 'value',
        text: `${SHOP_VALUE_OPEN}${shopValueId(node.attrs)}${SHOP_VALUE_CLOSE}`,
      });
    } else {
      const marks = node.marks ?? [];
      const href = marks.find((mark) => mark.type === 'link')?.attrs.href ?? null;
      const bold = marks.some((mark) => mark.type === 'bold');
      const italic = marks.some((mark) => mark.type === 'italic');
      for (const character of node.text) {
        line.push({
          kind: 'char',
          char: /[\r\n]/.test(character) ? ' ' : character,
          bold,
          italic,
          href,
        });
      }
    }
  }
  return lines;
}

/** Whitespace at the two ends of a line is not kept (the reader trims it too). */
function trimCells(cells: Cell[]): Cell[] {
  let from = 0;
  let to = cells.length;
  while (from < to && isSpace(cells[from] as Cell)) from += 1;
  while (to > from && isSpace(cells[to - 1] as Cell)) to -= 1;
  return cells.slice(from, to);
}

function elementsOf(cells: readonly Cell[]): Element[] {
  const elements: Element[] = [];
  for (const cell of cells) {
    const last = elements[elements.length - 1];
    if (cell.kind === 'char' && cell.href !== null) {
      if (last?.kind === 'link' && last.href === cell.href) last.cells.push(cell);
      else elements.push({ kind: 'link', href: cell.href, cells: [cell] });
    } else {
      elements.push({ kind: 'cell', cell });
    }
  }
  return elements;
}

const hasEmphasis = (cell: Cell, flag: Emphasis): boolean => cell.kind === 'char' && cell[flag];
const linkAllHas = (cells: readonly CharCell[], flag: Emphasis): boolean =>
  cells.every((cell) => cell[flag]);

/** Takes the emphasis off whitespace at the edges of a run of characters that has it. */
function stripEdges(run: readonly (CharCell | null)[], flag: Emphasis): void {
  const space = (cell: CharCell | null | undefined): cell is CharCell =>
    cell !== null && cell !== undefined && isSpace(cell);
  let from = 0;
  let to = run.length;
  let cell: CharCell | null | undefined;
  while (from < to && space((cell = run[from]))) {
    cell[flag] = false;
    from += 1;
  }
  while (to > from && space((cell = run[to - 1]))) {
    cell[flag] = false;
    to -= 1;
  }
}

/**
 * An emphasis marker cannot touch whitespace on its inside, so a span of emphasis hands its edge
 * whitespace back. A span runs over characters and over whole links (a link whose every character
 * has the emphasis lies inside the span); a link with the emphasis on only some characters ends the
 * span and holds spans of its own.
 */
function normalizeEmphasis(elements: readonly Element[]): void {
  for (const flag of EMPHASIS) {
    let outer: (CharCell | null)[] = [];
    const endOuter = (): void => {
      stripEdges(outer, flag);
      outer = [];
    };
    for (const element of elements) {
      if (element.kind === 'cell' && hasEmphasis(element.cell, flag)) {
        outer.push(element.cell as CharCell);
      } else if (element.kind === 'link' && linkAllHas(element.cells, flag)) {
        // A whole link lies inside the span; its bracket, not its text, is what the marker touches.
        outer.push(null);
      } else {
        endOuter();
        if (element.kind === 'link') {
          let inner: CharCell[] = [];
          for (const cell of [...element.cells, undefined]) {
            if (cell?.[flag] === true) {
              inner.push(cell);
            } else {
              stripEdges(inner, flag);
              inner = [];
            }
          }
        }
      }
    }
    endOuter();
  }
}

function renderLine(line: readonly Cell[]): string {
  const elements = elementsOf(trimCells([...line]));
  normalizeEmphasis(elements);
  let out = '';
  let current: Flags = { bold: false, italic: false };
  /** Writes the markers that turn the emphasis from the current state into `to`. */
  const shiftTo = (to: Flags): void => {
    const stars =
      (current.bold === to.bold ? 0 : BOLD_MARKER.length) +
      (current.italic === to.italic ? 0 : ITALIC_MARKER.length);
    out += ITALIC_MARKER.repeat(stars);
    current = { bold: to.bold, italic: to.italic };
  };
  const writeChar = (cell: CharCell): string => escapeWith(cell.char, TEXT_SPECIAL);

  for (const element of elements) {
    if (element.kind === 'cell' && element.cell.kind === 'value') {
      shiftTo({ bold: false, italic: false });
      out += element.cell.text;
    } else if (element.kind === 'cell') {
      const cell = element.cell as CharCell;
      shiftTo(cell);
      out += writeChar(cell);
    } else {
      const inherited = {
        bold: linkAllHas(element.cells, 'bold'),
        italic: linkAllHas(element.cells, 'italic'),
      };
      shiftTo(inherited);
      // `![` would read as an image, so a bang right before a link is escaped.
      if (out.endsWith('!')) out = `${out.slice(0, -1)}\\!`;
      out += '[';
      for (const cell of element.cells) {
        shiftTo(cell);
        out += writeChar(cell);
      }
      shiftTo(inherited);
      out += `](${escapeWith(element.href, HREF_SPECIAL)})`;
    }
  }
  shiftTo({ bold: false, italic: false });
  return out;
}

/**
 * The inline nodes as lines: a hard break ends a line with a backslash. Marks are written as one
 * emphasis span per run (see normalizeEmphasis), so no two runs of `*` touch.
 */
function inlineLines(nodes: readonly ArticleInline[] | undefined, escapeFirst: boolean): string[] {
  const rendered = cellsOf(nodes ?? []).map(renderLine);
  if (rendered.length === 1 && rendered[0] === '') return [];
  // A break at the very end keeps its backslash on the last line; no empty line follows it.
  if (rendered.length > 1 && rendered[rendered.length - 1] === '') rendered.pop();
  const last = rendered.length - 1;
  const hasTrailingBreak = cellsOf(nodes ?? []).length - 1 > last;
  return rendered.map((line, index) => {
    const body = escapeFirst || index > 0 ? escapeLineStart(line) : line;
    return index < last || hasTrailingBreak ? `${body}${HARD_BREAK_MARKER}` : body;
  });
}

function imageLine(attrs: { photoId: string; alt: string; caption: string }): string {
  const escape = (value: string): string => escapeWith(value, IMAGE_SPECIAL).replace(/\n/g, '\\n');
  const fields =
    attrs.alt === '' && attrs.caption === ''
      ? [attrs.photoId]
      : [attrs.photoId, attrs.alt, attrs.caption];
  return `${IMAGE_PREFIX} ${fields.map(escape).join(` ${IMAGE_FIELD_SEPARATOR} `)} ${IMAGE_SUFFIX}`;
}

const endsWithBreak = (line: string): boolean => (/\\+$/.exec(line)?.[0].length ?? 0) % 2 === 1;

function listLines(list: ArticleList, depth: number): string[] {
  const indent = LIST_INDENT.repeat(depth);
  const textIndent = `${indent}${LIST_INDENT}`;
  const start = list.attrs?.start ?? 1;
  const lines: string[] = [];
  list.content.forEach((item, index) => {
    const marker = list.type === 'bulletList' ? BULLET_MARKER : `${start + index}.`;
    const [first, ...rest] = item.content;
    const head = first?.type === 'paragraph' ? inlineLines(first.content, false) : [];
    const remaining = first?.type === 'paragraph' ? rest : item.content;
    lines.push(`${indent}${marker} ${head[0] ?? ''}`);
    for (const line of head.slice(1)) lines.push(`${textIndent}${line}`);
    let afterList = first?.type !== 'paragraph';
    for (const child of remaining) {
      if (child.type !== 'paragraph') {
        lines.push(...listLines(child, depth + 1));
        afterList = true;
        continue;
      }
      const extra = inlineLines(child.content, true);
      if (extra.length === 0) continue;
      if (!afterList) {
        // A second paragraph right after the first reads as the same paragraph after a break.
        const previous = lines.length - 1;
        if (endsWithBreak(lines[previous] ?? '')) lines.push(`${textIndent}${HARD_BREAK_MARKER}`);
        else lines[previous] = `${lines[previous] ?? ''}${HARD_BREAK_MARKER}`;
      }
      // After a nested list, a line at the text indent of this item starts a paragraph of the item.
      for (const line of extra) lines.push(`${textIndent}${line}`);
      afterList = false;
    }
  });
  return lines;
}

/** A number in plain digits (`1e-7` as `0.0000001`), the same value. */
function plainDecimal(value: number): string {
  const text = String(value);
  const match = /^(-?)(\d)(?:\.(\d+))?e([+-]\d+)$/.exec(text);
  if (match === null) return text;
  const [, sign = '', whole = '', fraction = '', exponent = '0'] = match;
  const digits = `${whole}${fraction}`;
  const shift = Number(exponent);
  return shift < 0
    ? `${sign}0.${'0'.repeat(-shift - 1)}${digits}`
    : `${sign}${digits.padEnd(shift + 1, '0')}`;
}

function blockLines(block: ArticleBlock): string[] {
  switch (block.type) {
    case 'paragraph':
      return inlineLines(block.content, true);
    case 'heading': {
      const flat = (block.content ?? []).map((node) =>
        node.type === 'hardBreak' ? { type: 'text' as const, text: ' ' } : node,
      );
      const text = inlineLines(flat, false).join(' ');
      return [`${HEADING_MARKER.repeat(block.attrs.level)} ${text}`.trimEnd()];
    }
    case 'bulletList':
    case 'orderedList':
      return listLines(block, 0);
    case 'callout': {
      const header = block.attrs.tone === 'warning' ? CALLOUT_TONES.WARNING : CALLOUT_TONES.INFO;
      const inner = joinBlocks(block.content.map(blockLines)).map((line) =>
        line === '' ? QUOTE_MARKER : `${QUOTE_MARKER} ${line}`,
      );
      // A callout with nothing in it keeps one empty quote line, which reads as an empty paragraph.
      return [
        `${QUOTE_MARKER} [!${header.toUpperCase()}]`,
        ...(inner.length > 0 ? inner : [QUOTE_MARKER]),
      ];
    }
    case 'image':
      return [imageLine(block.attrs)];
    case 'video':
      return [
        `${VIDEO_DIRECTIVE}[${escapeWith(block.attrs.title, /[\\\]]/g)}](${youtubeWatchUrl(block.attrs.videoId)})`,
      ];
    case 'map': {
      const { lat, lng, zoom, label } = block.attrs;
      return [
        `${MAP_DIRECTIVE}[${escapeWith(label, /[\\\]]/g)}](${plainDecimal(lat)},${plainDecimal(lng)},${zoom})`,
      ];
    }
    case 'chatButtons':
      return [CHAT_DIRECTIVE];
  }
}

/** The blocks' lines with a blank line between blocks; a block with no lines is left out. */
function joinBlocks(blocks: readonly string[][]): string[] {
  return blocks
    .filter((lines) => lines.length > 0)
    .flatMap((lines, index) => (index === 0 ? lines : ['', ...lines]));
}

/**
 * The body as the Markdown subset of the writer agent. An image becomes an `<!-- image: … -->`
 * line, which markdownToBody reads back as the same image.
 *
 * Reading the result back gives the same body, except for changes that leave the rendered article
 * as it was (so `show` prints exactly what a save would store):
 * - an ordered list that starts at 1 loses its `start` attribute;
 * - whitespace at the ends of a paragraph, a heading, a list item or a line before or after a hard
 *   break is dropped;
 * - whitespace at the edges of a bold or italic run loses that mark (a marker cannot touch
 *   whitespace on its inside);
 * - neighbouring text with the same marks is one node, and marks come as bold, italic, link;
 * - an empty paragraph is left out;
 * - a hard break in a heading becomes a space, and a newline character inside text becomes a space;
 * - a list item with two paragraphs in a row (no nested list between them) becomes one paragraph
 *   with a hard break between; a paragraph after a nested list keeps its place;
 * - an item that starts with a nested list gets an empty first paragraph;
 * - two lists of the same type, one after the other inside one list item with nothing between
 *   them, merge into one;
 * - an empty callout reads back with one empty paragraph.
 */
export function bodyToMarkdown(body: ArticleBody): string {
  const lines = joinBlocks(body.content.map(blockLines));
  return lines.length === 0 ? '' : `${lines.join('\n')}\n`;
}
