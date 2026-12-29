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

/** The mark that ends a name in running text: on a line of its own it needs none. */
const NAME_END = /\s*(?<![.。])[.。:：]?\s*$/;
/** What joins the words to the name before them. */
const JOINT = /^\s*(?:[.:,。：，、]|[–—-](?=\s))?\s*/;

const isBold = (node: ArticleInline | undefined) =>
  node?.type === 'text' && (node.marks ?? []).some(({ type }) => type === 'bold');

/** The name in its own weight, without the mark that ended it. */
function nameOf(nodes: readonly ArticleInline[]): ArticleInline[] {
  return nodes.map((node, index) => {
    if (node.type !== 'text') return node;
    return {
      ...node,
      text: index === nodes.length - 1 ? node.text.replace(NAME_END, '') : node.text,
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
