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
  BREAK_CHAR,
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

function textOf(node: Extract<ArticleInline, { type: 'text' }>): string {
  let result = escapeWith(node.text.replace(/\n/g, ' '), TEXT_SPECIAL);
  const marks = node.marks ?? [];
  const link = marks.find((mark) => mark.type === 'link');
  if (link !== undefined) result = `[${result}](${escapeWith(link.attrs.href, HREF_SPECIAL)})`;
  if (marks.some((mark) => mark.type === 'italic'))
    result = `${ITALIC_MARKER}${result}${ITALIC_MARKER}`;
  if (marks.some((mark) => mark.type === 'bold')) result = `${BOLD_MARKER}${result}${BOLD_MARKER}`;
  return result;
}

/** The inline nodes as lines: a hard break ends a line with a backslash. */
function inlineLines(nodes: readonly ArticleInline[] | undefined, escapeFirst: boolean): string[] {
  const joined = (nodes ?? [])
    .map((node) => {
      if (node.type === 'hardBreak') return BREAK_CHAR;
      if (node.type === 'shopValue')
        return `${SHOP_VALUE_OPEN}${shopValueId(node.attrs)}${SHOP_VALUE_CLOSE}`;
      return textOf(node);
    })
    .join('');
  if (joined.trim() === '') return [];
  const lines = joined.split(BREAK_CHAR);
  return lines.map((line, index) => {
    const body = escapeFirst || index > 0 ? escapeLineStart(line) : line;
    return index < lines.length - 1 ? `${body}${HARD_BREAK_MARKER}` : body;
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

function listLines(list: ArticleList, depth: number): string[] {
  const indent = LIST_INDENT.repeat(depth);
  const start = list.attrs?.start ?? 1;
  const lines: string[] = [];
  list.content.forEach((item, index) => {
    const marker = list.type === 'bulletList' ? BULLET_MARKER : `${start + index}.`;
    const [first, ...rest] = item.content;
    const head = first?.type === 'paragraph' ? inlineLines(first.content, false) : [];
    const remaining = first?.type === 'paragraph' ? rest : item.content;
    lines.push(`${indent}${marker} ${head[0] ?? ''}`);
    for (const line of head.slice(1)) lines.push(`${indent}${LIST_INDENT}${line}`);
    for (const child of remaining) {
      if (child.type === 'paragraph') {
        // A second paragraph of one item reads as the same paragraph after a line break.
        const extra = inlineLines(child.content, true);
        if (extra.length === 0) continue;
        const previous = lines.length - 1;
        lines[previous] = `${lines[previous] ?? ''}${HARD_BREAK_MARKER}`;
        for (const line of extra) lines.push(`${indent}${LIST_INDENT}${line}`);
      } else {
        lines.push(...listLines(child, depth + 1));
      }
    }
  });
  return lines;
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
      return [`${QUOTE_MARKER} [!${header.toUpperCase()}]`, ...inner];
    }
    case 'image':
      return [imageLine(block.attrs)];
    case 'video':
      return [
        `${VIDEO_DIRECTIVE}[${escapeWith(block.attrs.title, /[\\\]]/g)}](${youtubeWatchUrl(block.attrs.videoId)})`,
      ];
    case 'map': {
      const { lat, lng, zoom, label } = block.attrs;
      return [`${MAP_DIRECTIVE}[${escapeWith(label, /[\\\]]/g)}](${lat},${lng},${zoom})`];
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
 */
export function bodyToMarkdown(body: ArticleBody): string {
  const lines = joinBlocks(body.content.map(blockLines));
  return lines.length === 0 ? '' : `${lines.join('\n')}\n`;
}
