import type { ArticleBlock, ArticleBody } from '@motorent/contracts/article-body';
import type { ShopValueRef } from '@motorent/contracts/shop-values';
import { headingIds } from './heading-ids';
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

/** The level 2 headings of a body that show something, in order. */
export function headings(body: ArticleBody, values: (ref: ShopValueRef) => string): GuideHeading[] {
  const idOf = headingIds();
  return body.content.flatMap((block) => {
    if (block.type !== 'heading' || block.attrs.level !== 2) return [];
    const text = inlineText(block.content ?? [], values).trim();
    return text === '' ? [] : [{ id: idOf(ID_PREFIX, block), text, block }];
  });
}
