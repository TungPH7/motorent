import {
  linkHrefSchema,
  type ArticleInline,
  type ArticleMark,
} from '@motorent/contracts/article-body';
import { shopValueRefSchema, type ShopValueRef } from '@motorent/contracts/shop-values';
import { MarkdownError } from './markdown-problem.js';
import {
  BREAK_CHAR,
  ESCAPABLE,
  SHOP_VALUE_CLOSE,
  SHOP_VALUE_MODEL_SEPARATOR,
  SHOP_VALUE_OPEN,
} from './markdown-syntax.js';

export interface Line {
  text: string;
  no: number;
}

export interface JoinedLines {
  text: string;
  lineAt: (pos: number) => number;
}

/**
 * Joins the lines of one paragraph: a line ending in a backslash is followed by a break, any other
 * by a space. Leading and trailing whitespace of each line is dropped.
 */
export function joinLines(lines: readonly Line[]): JoinedLines {
  let text = '';
  const starts: { pos: number; no: number }[] = [];
  lines.forEach((line, index) => {
    let part = line.text.trimEnd();
    let hardBreak = false;
    const slashes = part.length - part.replace(/\\+$/, '').length;
    if (slashes % 2 === 1) {
      part = part.slice(0, -1).trimEnd();
      hardBreak = true;
    }
    part = part.trimStart();
    starts.push({ pos: text.length, no: line.no });
    text += part;
    if (hardBreak) text += BREAK_CHAR;
    else if (index < lines.length - 1) text += ' ';
  });
  const lineAt = (pos: number): number => {
    let no = starts[0]?.no ?? 1;
    for (const start of starts) {
      if (start.pos <= pos) no = start.no;
    }
    return no;
  };
  return { text, lineAt };
}

interface Flags {
  bold: boolean;
  italic: boolean;
}

/** The text of the inline Markdown as nodes: text with marks, line breaks and shop values. */
export function parseInline(joined: JoinedLines): ArticleInline[] {
  return tokenize(joined, 0, joined.text.length, { bold: false, italic: false }, false);
}

function tokenize(
  joined: JoinedLines,
  start: number,
  end: number,
  inherited: Flags,
  inLink: boolean,
  href: string | null = null,
): ArticleInline[] {
  const { text, lineAt } = joined;
  const nodes: ArticleInline[] = [];
  const flags: Flags = { ...inherited };
  const openedAt: Record<keyof Flags, number> = { bold: -1, italic: -1 };
  let buffer = '';
  let emitted = 0;

  const flush = (): void => {
    if (buffer === '') return;
    const marks: ArticleMark[] = [];
    if (flags.bold) marks.push({ type: 'bold' });
    if (flags.italic) marks.push({ type: 'italic' });
    if (href !== null) marks.push({ type: 'link', attrs: { href } });
    nodes.push(
      marks.length > 0 ? { type: 'text', text: buffer, marks } : { type: 'text', text: buffer },
    );
    buffer = '';
  };
  const toggle = (flag: keyof Flags, pos: number): void => {
    flush();
    if (flags[flag]) {
      // An emphasis that was open before this link may not close inside it, and may not be empty.
      if (openedAt[flag] === -1 || openedAt[flag] === emitted) {
        throw new MarkdownError(lineAt(pos), 'bad-emphasis');
      }
      flags[flag] = false;
    } else {
      flags[flag] = true;
      openedAt[flag] = emitted;
    }
  };

  let i = start;
  while (i < end) {
    const char = text.charAt(i);
    const next = text.charAt(i + 1);
    if (char === '\\' && i + 1 < end && ESCAPABLE.test(next)) {
      buffer += next;
      emitted += 1;
      i += 2;
    } else if (char === BREAK_CHAR) {
      flush();
      nodes.push({ type: 'hardBreak' });
      emitted += 1;
      i += 1;
    } else if (char === '*') {
      let runEnd = i;
      while (runEnd < end && text.charAt(runEnd) === '*') runEnd += 1;
      // CommonMark's flanking rule: a run followed by whitespace cannot open an emphasis, a run
      // preceded by whitespace cannot close one; such a star is plain text (`2 * 3`).
      const canOpen = runEnd < end && !/\s/.test(text.charAt(runEnd));
      const canClose = i > start && !/\s/.test(text.charAt(i - 1));
      let rest = runEnd - i;
      while (rest > 0) {
        const flag = rest >= 2 ? 'bold' : 'italic';
        const length = flag === 'bold' ? 2 : 1;
        if (flags[flag] ? canClose : canOpen) {
          toggle(flag, runEnd - rest);
        } else {
          buffer += '*'.repeat(length);
          emitted += 1;
        }
        rest -= length;
      }
      i = runEnd;
    } else if (char === '[') {
      if (inLink) throw new MarkdownError(lineAt(i), 'bad-link');
      flush();
      const link = readLink(joined, i, end);
      nodes.push(...tokenize(joined, i + 1, link.textEnd, flags, true, link.href));
      emitted += 1;
      i = link.next;
    } else if (text.startsWith(SHOP_VALUE_OPEN, i)) {
      const close = text.indexOf(SHOP_VALUE_CLOSE, i + SHOP_VALUE_OPEN.length);
      if (close === -1 || close >= end) throw new MarkdownError(lineAt(i), 'unknown-shop-value');
      flush();
      nodes.push({
        type: 'shopValue',
        attrs: readShopValue(text.slice(i + SHOP_VALUE_OPEN.length, close), lineAt(i)),
      });
      emitted += 1;
      i = close + SHOP_VALUE_CLOSE.length;
    } else if (char === '!' && next === '[') {
      throw new MarkdownError(lineAt(i), 'unsupported-image');
    } else if (char === '<' && /[A-Za-z/!]/.test(next)) {
      throw new MarkdownError(lineAt(i), 'unsupported-html');
    } else {
      buffer += char;
      emitted += 1;
      i += 1;
    }
  }
  flush();
  if (flags.bold !== inherited.bold || flags.italic !== inherited.italic) {
    throw new MarkdownError(lineAt(Math.max(start, end - 1)), 'bad-emphasis');
  }
  return nodes;
}

/** Finds the end of `[text](href)` that opens at `open`; every failure is a bad link. */
function readLink(
  joined: JoinedLines,
  open: number,
  end: number,
): { textEnd: number; href: string; next: number } {
  const { text, lineAt } = joined;
  const fail = (): never => {
    throw new MarkdownError(lineAt(open), 'bad-link');
  };
  let i = open + 1;
  while (i < end && text.charAt(i) !== ']') {
    if (text.charAt(i) === '[') fail();
    i += text.charAt(i) === '\\' ? 2 : 1;
  }
  const textEnd = i;
  if (textEnd >= end || textEnd === open + 1 || text.charAt(textEnd + 1) !== '(') fail();
  let href = '';
  i = textEnd + 2;
  while (i < end && text.charAt(i) !== ')') {
    if (text.charAt(i) === '\\' && i + 1 < end) {
      href += text.charAt(i + 1);
      i += 2;
    } else {
      href += text.charAt(i);
      i += 1;
    }
  }
  if (i >= end || !linkHrefSchema.safeParse(href).success) fail();
  return { textEnd, href, next: i + 1 };
}

function readShopValue(content: string, line: number): ShopValueRef {
  const at = content.indexOf(SHOP_VALUE_MODEL_SEPARATOR);
  const ref = shopValueRefSchema.safeParse({
    key: at === -1 ? content : content.slice(0, at),
    modelId: at === -1 ? null : content.slice(at + SHOP_VALUE_MODEL_SEPARATOR.length),
  });
  if (!ref.success) throw new MarkdownError(line, 'unknown-shop-value');
  return ref.data;
}
