import type { ArticleBlock, ArticleBody } from '@motorent/contracts/article-body';
import type { ShopValueRef } from '@motorent/contracts/shop-values';
import { inlineText } from './plain-text';

/** A section of a guide, as its contents list links to it. */
export interface GuideHeading {
  /** What the address names (`#section-riding-the-pass`). */
  id: string;
  text: string;
  /** The heading in the body, which carries the id. */
  block: ArticleBlock;
}

/** No other id of the page starts so. */
const ID_PREFIX = 'section';
/** All but the letters (with their accents) and the digits of any language. */
const NOT_LETTERS = /[^\p{L}\p{M}\p{N}]+/gu;

/** A heading's words as an id. A number of the shop changes with its price: it is left out. */
function idOf(block: Extract<ArticleBlock, { type: 'heading' }>): string {
  const words = inlineText(block.content ?? [], () => ' ')
    .normalize('NFC')
    .toLowerCase()
    .split(NOT_LETTERS)
    .filter((word) => word !== '');
  return [ID_PREFIX, ...words].join('-');
}

/**
 * The level 2 headings of a body that show something, in order. An id comes from the heading's own
 * words, not from its place, so a link to a section still works when others are added; the second
 * heading of the same words gets a number.
 */
export function headings(body: ArticleBody, values: (ref: ShopValueRef) => string): GuideHeading[] {
  const taken = new Set<string>();
  const found: GuideHeading[] = [];
  for (const block of body.content) {
    if (block.type !== 'heading' || block.attrs.level !== 2) continue;
    const text = inlineText(block.content ?? [], values).trim();
    if (text === '') continue;
    const base = idOf(block);
    let id = base;
    for (let copy = 2; taken.has(id); copy += 1) id = `${base}-${copy}`;
    taken.add(id);
    found.push({ id, text, block });
  }
  return found;
}
