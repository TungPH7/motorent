import type {
  ArticleBlock,
  ArticleInline,
  ArticleListItemNode,
} from '@motorent/contracts/article-body';

/** A stop of the road: a list item, its name apart from its words. */
export interface RoadStop {
  /** The words in bold at its start; null when it starts with plain ones. */
  name: ArticleInline[] | null;
  /** What follows the name on the same line. */
  words: ArticleInline[];
  /** The item's further lines and lists. */
  more: ArticleBlock[];
}

/** The marks that end a name in running text: on a line of its own it needs none. */
const FULL_STOPS = ['.', '。'];
const COLONS = [':', '：'];
/** Shortened words of an address in the shop's languages, whose dot is theirs, in small letters. */
const SHORTENED = new Set('st rd ave blvd dr mt hwy etc av bd bld rte tp tx p q đ'.split(' '));
/** What joins the words to the name before them. */
const JOINT = /^\s*(?:[.:,。：，、]|[–—-](?=\s))?\s*/;

const isBold = (node: ArticleInline | undefined) =>
  node?.type === 'text' && (node.marks ?? []).some(({ type }) => type === 'bold');

/** The dot at the end of a text belongs to its last word: "St.", "a.m.". */
function endsShortened(text: string): boolean {
  const last = text.slice(0, -1).split(/\s/).at(-1) ?? '';
  const letters = last.replace(/^[^\p{L}]+/u, '').toLowerCase();
  const parts = letters.split('.');
  return SHORTENED.has(letters) || (parts.length > 1 && parts.every((part) => part.length === 1));
}

/** A name without the mark that ended it; an ellipsis stays. */
function withoutEndMark(name: string): string {
  const text = name.trimEnd();
  const [mark = '', before = ''] = [text.at(-1), text.at(-2)];
  const ends =
    COLONS.includes(mark) ||
    (FULL_STOPS.includes(mark) && !FULL_STOPS.includes(before) && !endsShortened(text));
  return ends ? text.slice(0, -1).trimEnd() : text;
}

/** The name in its own weight, without the mark that ended it. */
function nameOf(nodes: readonly ArticleInline[]): ArticleInline[] {
  return nodes.map((node, index) => {
    if (node.type !== 'text') return node;
    return {
      ...node,
      text: index === nodes.length - 1 ? withoutEndMark(node.text) : node.text,
      marks: (node.marks ?? []).filter(({ type }) => type !== 'bold'),
    };
  });
}

/** The words after a name, without the line break or the mark that joined them to it. */
function wordsAfter(nodes: readonly ArticleInline[]): ArticleInline[] {
  const start = nodes.findIndex(
    (node) => node.type === 'shopValue' || (node.type === 'text' && node.text.trim() !== ''),
  );
  if (start < 0) return [];
  const [first, ...rest] = nodes.slice(start);
  if (first?.type !== 'text') return nodes.slice(start);
  const text = first.text.replace(JOINT, '');
  return text === '' ? wordsAfter(rest) : [{ ...first, text }, ...rest];
}

/** A list item as a stop: bold words at the start of its first line are its name. */
export function roadStop({ content }: ArticleListItemNode): RoadStop {
  const [line, ...more] = content;
  if (line?.type !== 'paragraph') return { name: null, words: [], more: content };
  const nodes = line.content ?? [];
  const end = nodes.findIndex((node) => !isBold(node));
  const bold = end < 0 ? nodes : nodes.slice(0, end);
  const named = bold.some((node) => node.type === 'text' && node.text.trim() !== '');
  return named
    ? { name: nameOf(bold), words: wordsAfter(nodes.slice(bold.length)), more }
    : { name: null, words: nodes, more };
}
