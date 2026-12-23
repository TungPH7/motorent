import {
  ARTICLE_LIST_MAX_DEPTH,
  articleBodySchema,
  type ArticleBlock,
  type ArticleBody,
  type ArticleList,
  type ArticleListItemNode,
  type ArticleParagraph,
} from '@motorent/contracts/article-body';
import { MAP_MAX_ZOOM, MAP_MIN_ZOOM, geoPointSchema } from '@motorent/contracts/geo';
import { parseYouTubeId } from '@motorent/contracts/youtube';
import { MarkdownError, type MarkdownProblem } from './markdown-problem.js';
import {
  CALLOUT_TONES,
  CHAT_DIRECTIVE,
  DIRECTIVE_PREFIX,
  HEADING_LEVELS,
  HEADING_MARKER,
  IMAGE_FIELD_MAX,
  IMAGE_FIELD_SEPARATOR,
  IMAGE_PREFIX,
  IMAGE_SUFFIX,
  MAP_DIRECTIVE,
  QUOTE_MARKER,
  VIDEO_DIRECTIVE,
} from './markdown-syntax.js';
import { joinLines, parseInline, type Line } from './parse-inline.js';

export type MarkdownResult =
  { ok: true; body: ArticleBody } | { ok: false; line: number; reason: MarkdownProblem };

type CalloutContent = Extract<ArticleBlock, { type: 'callout' }>['content'][number];

interface Located {
  block: ArticleBlock;
  line: number;
}

/** A list item, or (`paragraph`) a paragraph that goes on in an item after its nested lists. */
interface ListEntry {
  depth: number;
  ordered: boolean;
  start: number;
  paragraph: boolean;
  /** Columns of indent at which text belongs to this entry's item. */
  contentIndent: number;
  lines: Line[];
}

const LIST_ITEM = /^( *)(?:-|(\d+)\.) (.*)$/;
const LIST_MARKER_AFTER_INDENT = /^(?:-|\d+\.) /;
const HEADING = /^(#+)(?: (.*))?$/;
/** A number as plain digits: no hex, no exponent, no empty text. */
const PLAIN_DECIMAL = /^-?\d+(?:\.\d+)?$/;
const HTML_START = /^<[A-Za-z/!]/;
const CODE_FENCE = /^\s*(?:```|~~~)/;
const RULE = /^(?:-{3,}|_{3,}|\*{3,})$/;
const CALLOUT_HEADER = /^>\s?\[!([A-Za-z]+)\]\s*$/;

/**
 * Reads the Markdown subset of the writer agent as an article body. Line by line: each line is a
 * block start (heading, list item, quote, directive, image comment), a blank line, or text.
 */
export function markdownToBody(markdown: string): MarkdownResult {
  const lines = markdown.split(/\r?\n/).map((text, index) => ({ text, no: index + 1 }));
  try {
    const located = parseBlocks(lines, false);
    const body = { type: 'doc' as const, content: located.map((item) => item.block) };
    const checked = articleBodySchema.safeParse(body);
    if (!checked.success) {
      const index = checked.error.issues[0]?.path[1];
      const line = typeof index === 'number' ? (located[index]?.line ?? 1) : 1;
      return { ok: false, line, reason: 'invalid-body' };
    }
    return { ok: true, body: checked.data };
  } catch (error) {
    if (error instanceof MarkdownError)
      return { ok: false, line: error.line, reason: error.reason };
    throw error;
  }
}

function parseBlocks(lines: readonly Line[], inCallout: boolean): Located[] {
  const blocks: Located[] = [];
  let paragraph: Line[] = [];
  let entries: ListEntry[] = [];
  // True from a blank line that ended a list until the next line of text.
  let afterList = false;

  const fail = (line: Line, reason: MarkdownProblem): never => {
    throw new MarkdownError(line.no, reason);
  };
  const flush = (): void => {
    if (paragraph.length > 0) {
      const first = paragraph[0] as Line;
      blocks.push({ block: paragraphOf(paragraph), line: first.no });
      paragraph = [];
    }
    if (entries.length > 0) {
      const first = entries[0] as ListEntry;
      const lists = buildLists(entries, { pos: 0 }, 1);
      for (const list of lists) blocks.push({ block: list, line: first.lines[0]?.no ?? 1 });
      entries = [];
    }
  };
  const forbidInCallout = (line: Line): void => {
    if (inCallout) fail(line, 'unsupported-in-callout');
  };

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] as Line;
    const text = line.text;
    const trimmed = text.trim();

    if (trimmed === '') {
      afterList = afterList || entries.length > 0;
      flush();
    } else if (isStrayListIndent(text, entries.length > 0, afterList)) {
      fail(line, 'bad-list-indent');
    } else if (CODE_FENCE.test(text)) {
      fail(line, 'unsupported-code');
    } else if (HTML_START.test(trimmed)) {
      flush();
      blocks.push({ block: imageOf(line, trimmed), line: line.no });
    } else if (trimmed.startsWith('|')) {
      fail(line, 'unsupported-table');
    } else if (text.startsWith(HEADING_MARKER)) {
      flush();
      forbidInCallout(line);
      blocks.push({ block: headingOf(line), line: line.no });
    } else if (text.startsWith(QUOTE_MARKER)) {
      flush();
      forbidInCallout(line);
      const end = calloutEnd(lines, index);
      blocks.push({ block: calloutOf(lines.slice(index, end)), line: line.no });
      index = end - 1;
    } else if (text.startsWith(DIRECTIVE_PREFIX)) {
      flush();
      forbidInCallout(line);
      blocks.push({ block: directiveOf(line), line: line.no });
    } else if (RULE.test(trimmed)) {
      fail(line, 'unsupported-rule');
    } else if (LIST_ITEM.test(text)) {
      if (paragraph.length > 0) flush();
      entries.push(listEntryOf(line, entries[entries.length - 1]));
    } else if (entries.length > 0) {
      entries.push(...textAfterListItem(entries[entries.length - 1] as ListEntry, line));
    } else {
      paragraph.push(line);
    }
    if (trimmed !== '') afterList = false;
  }
  flush();

  if (inCallout) {
    for (const item of blocks) {
      if (!isCalloutContent(item.block))
        throw new MarkdownError(item.line, 'unsupported-in-callout');
    }
  }
  return blocks;
}

/**
 * An indent that cannot be told from a list's: a tab in the indent of a list item or of a line
 * inside a list, or an indented line after a blank line that ended a list (it would split the list).
 */
function isStrayListIndent(text: string, inList: boolean, afterList: boolean): boolean {
  const indent = /^[ \t]*/.exec(text)?.[0] ?? '';
  if (indent === '') return false;
  if (afterList) return true;
  if (!indent.includes('\t')) return false;
  return inList || LIST_MARKER_AFTER_INDENT.test(text.slice(indent.length));
}

/**
 * A line of text right after a list entry. Indented as deep as the entry's text (or not indented
 * evenly), it goes on with that entry. Indented at the text of an outer item, it is a new paragraph
 * of that item, after its nested lists.
 */
function textAfterListItem(last: ListEntry, line: Line): ListEntry[] {
  const indent = line.text.length - line.text.trimStart().length;
  if (indent >= last.contentIndent || indent < 2 || indent % 2 !== 0) {
    last.lines.push(line);
    return [];
  }
  return [
    {
      depth: indent / 2,
      ordered: false,
      start: 1,
      paragraph: true,
      contentIndent: indent,
      lines: [line],
    },
  ];
}

function isCalloutContent(block: ArticleBlock): block is CalloutContent {
  return (
    block.type === 'paragraph' ||
    block.type === 'bulletList' ||
    block.type === 'orderedList' ||
    block.type === 'image'
  );
}

function paragraphOf(lines: readonly Line[]): ArticleParagraph {
  const content = parseInline(joinLines(lines));
  return content.length > 0 ? { type: 'paragraph', content } : { type: 'paragraph' };
}

function headingOf(line: Line): ArticleBlock {
  const match = HEADING.exec(line.text.trimEnd());
  const level = match?.[1]?.length;
  if (level !== HEADING_LEVELS[0] && level !== HEADING_LEVELS[1]) {
    throw new MarkdownError(line.no, 'unsupported-heading');
  }
  const content = parseInline(joinLines([{ text: match?.[2] ?? '', no: line.no }]));
  return content.length > 0
    ? { type: 'heading', attrs: { level }, content }
    : { type: 'heading', attrs: { level } };
}

function listEntryOf(line: Line, previous: ListEntry | undefined): ListEntry {
  const match = LIST_ITEM.exec(line.text);
  const indent = match?.[1]?.length ?? 0;
  const depth = indent / 2 + 1;
  if (depth > ARTICLE_LIST_MAX_DEPTH) throw new MarkdownError(line.no, 'list-too-deep');
  if (indent % 2 !== 0 || depth > (previous?.depth ?? 0) + 1) {
    throw new MarkdownError(line.no, 'bad-list-indent');
  }
  const number = match?.[2];
  return {
    depth,
    ordered: number !== undefined,
    start: number === undefined ? 1 : Number(number),
    paragraph: false,
    contentIndent: indent + 2,
    lines: [{ text: match?.[3] ?? '', no: line.no }],
  };
}

/** The lists that start at `cursor` and sit at `depth`, with the deeper ones inside their items. */
function buildLists(entries: readonly ListEntry[], cursor: { pos: number }, depth: number) {
  const lists: ArticleList[] = [];
  const isItem = (entry: ListEntry | undefined): entry is ListEntry =>
    entry !== undefined && !entry.paragraph && entry.depth === depth;
  while (isItem(entries[cursor.pos])) {
    const first = entries[cursor.pos] as ListEntry;
    const items: ArticleListItemNode[] = [];
    for (
      let entry = entries[cursor.pos];
      isItem(entry) && entry.ordered === first.ordered;
      entry = entries[cursor.pos]
    ) {
      cursor.pos += 1;
      const content: ArticleListItemNode['content'] = [paragraphOf(entry.lines)];
      for (let next = entries[cursor.pos]; next !== undefined; next = entries[cursor.pos]) {
        if (next.paragraph && next.depth === depth) {
          cursor.pos += 1;
          content.push(paragraphOf(next.lines));
        } else if (!next.paragraph && next.depth > depth) {
          const before = cursor.pos;
          content.push(...buildLists(entries, cursor, depth + 1));
          if (cursor.pos === before) break;
        } else {
          break;
        }
      }
      items.push({ type: 'listItem', content });
    }
    lists.push({
      type: first.ordered ? 'orderedList' : 'bulletList',
      ...(first.ordered && first.start !== 1 ? { attrs: { start: first.start } } : {}),
      content: items,
    });
  }
  return lists;
}

/** The first line after the quote that starts at `from`. */
function calloutEnd(lines: readonly Line[], from: number): number {
  let end = from;
  while (end < lines.length && (lines[end] as Line).text.startsWith(QUOTE_MARKER)) end += 1;
  return end;
}

function calloutOf(quote: readonly Line[]): ArticleBlock {
  const header = quote[0] as Line;
  const tone = toneOf(CALLOUT_HEADER.exec(header.text.trimEnd())?.[1]);
  if (tone === null) throw new MarkdownError(header.no, 'unsupported-blockquote');
  const inner = quote.slice(1).map((line) => ({
    no: line.no,
    text: line.text.slice(QUOTE_MARKER.length).replace(/^ /, ''),
  }));
  const content = parseBlocks(inner, true).map((item) => item.block);
  // A quote line with nothing on it is an empty paragraph; a header alone is a callout left open.
  if (content.length === 0 && inner.length > 0) content.push({ type: 'paragraph' });
  const [first, ...rest] = content;
  if (first === undefined || !isCalloutContent(first)) {
    throw new MarkdownError(header.no, 'unclosed-callout');
  }
  return { type: 'callout', attrs: { tone }, content: [first, ...rest.filter(isCalloutContent)] };
}

function toneOf(word: string | undefined): 'info' | 'warning' | null {
  const key = word?.toUpperCase();
  if (key === 'INFO') return CALLOUT_TONES.INFO;
  if (key === 'WARNING') return CALLOUT_TONES.WARNING;
  return null;
}

/** `<!-- image: id | alt | caption -->`; any other tag or comment is HTML, which is refused. */
function imageOf(line: Line, trimmed: string): ArticleBlock {
  if (!trimmed.startsWith(IMAGE_PREFIX)) throw new MarkdownError(line.no, 'unsupported-html');
  if (
    !trimmed.endsWith(IMAGE_SUFFIX) ||
    trimmed.length < IMAGE_PREFIX.length + IMAGE_SUFFIX.length
  ) {
    throw new MarkdownError(line.no, 'bad-image');
  }
  const inner = trimmed.slice(IMAGE_PREFIX.length, trimmed.length - IMAGE_SUFFIX.length);
  const fields = splitImageFields(inner);
  const [photoId, alt = '', caption = ''] = fields;
  if (fields.length > IMAGE_FIELD_MAX || photoId === undefined || photoId === '') {
    throw new MarkdownError(line.no, 'bad-image');
  }
  return { type: 'image', attrs: { photoId, alt, caption } };
}

/** Splits at unescaped bars, drops one space of padding on each side, then unescapes. */
function splitImageFields(inner: string): string[] {
  const raw: string[] = [''];
  for (let i = 0; i < inner.length; i += 1) {
    const char = inner.charAt(i);
    if (char === '\\' && i + 1 < inner.length) {
      raw[raw.length - 1] += char + inner.charAt(i + 1);
      i += 1;
    } else if (char === IMAGE_FIELD_SEPARATOR) {
      raw.push('');
    } else {
      raw[raw.length - 1] += char;
    }
  }
  return raw.map((field) =>
    field
      .replace(/^ /, '')
      .replace(/ $/, '')
      .replace(/\\(.)/g, (_all, escaped: string) => (escaped === 'n' ? '\n' : escaped)),
  );
}

function directiveOf(line: Line): ArticleBlock {
  const text = line.text.trim();
  if (text === CHAT_DIRECTIVE) return { type: 'chatButtons' };
  const isVideo = text.startsWith(`${VIDEO_DIRECTIVE}[`);
  const isMap = text.startsWith(`${MAP_DIRECTIVE}[`);
  if (!isVideo && !isMap) throw new MarkdownError(line.no, 'unsupported-directive');
  const problem: MarkdownProblem = isVideo ? 'bad-video-link' : 'bad-map';
  const parts = splitDirective(text.slice((isVideo ? VIDEO_DIRECTIVE : MAP_DIRECTIVE).length));
  if (parts === null) throw new MarkdownError(line.no, problem);

  if (isVideo) {
    const videoId = parseYouTubeId(parts.target);
    if (videoId === null) throw new MarkdownError(line.no, problem);
    return { type: 'video', attrs: { provider: 'youtube', videoId, title: parts.label } };
  }
  const numbers = parts.target
    .split(',')
    .map((part) => (PLAIN_DECIMAL.test(part.trim()) ? Number(part.trim()) : NaN));
  const [lat, lng, zoom] = numbers;
  const point = geoPointSchema.safeParse({ lat, lng });
  if (
    numbers.length !== 3 ||
    !point.success ||
    zoom === undefined ||
    !Number.isInteger(zoom) ||
    zoom < MAP_MIN_ZOOM ||
    zoom > MAP_MAX_ZOOM
  ) {
    throw new MarkdownError(line.no, problem);
  }
  return { type: 'map', attrs: { ...point.data, zoom, label: parts.label } };
}

/** `[label](target)` and nothing after it; a backslash escapes `]` and `)` and itself. */
function splitDirective(rest: string): { label: string; target: string } | null {
  const read = (from: number, close: string): { value: string; next: number } | null => {
    let value = '';
    for (let i = from; i < rest.length; i += 1) {
      const char = rest.charAt(i);
      if (char === '\\' && i + 1 < rest.length) {
        value += rest.charAt(i + 1);
        i += 1;
      } else if (char === close) {
        return { value, next: i + 1 };
      } else {
        value += char;
      }
    }
    return null;
  };
  const label = rest.startsWith('[') ? read(1, ']') : null;
  if (label === null || rest.charAt(label.next) !== '(') return null;
  const target = read(label.next + 1, ')');
  if (target === null || target.next !== rest.length) return null;
  return { label: label.value, target: target.value };
}
