import type { ArticleBlock } from '@motorent/contracts/article-body';
import { inlineText } from './plain-text';

export type HeadingBlock = Extract<ArticleBlock, { type: 'heading' }>;

/** All but the letters (with their accents) and the digits of any language. */
const NOT_LETTERS = /[^\p{L}\p{M}\p{N}]+/gu;

/** A heading's words as an id. A number of the shop changes with its price: it is left out. */
function idOf(prefix: string, block: HeadingBlock): string {
  const words = inlineText(block.content ?? [], () => ' ')
    .normalize('NFC')
    .toLowerCase()
    .split(NOT_LETTERS)
    .filter((word) => word !== '');
  return [prefix, ...words].join('-');
}

/**
 * The ids of one page's headings, asked for in the order of the page. An id comes from the
 * heading's own words, not from its place, so a link to it still works when others are added; the
 * second heading of the same words gets a number. The prefix keeps it apart from the page's other
 * ids.
 */
export function headingIds(): (prefix: string, block: HeadingBlock) => string {
  const taken = new Set<string>();
  return (prefix, block) => {
    const base = idOf(prefix, block);
    let id = base;
    for (let copy = 2; taken.has(id); copy += 1) id = `${base}-${copy}`;
    taken.add(id);
    return id;
  };
}
