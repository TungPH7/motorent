import type { ArticleBlock, ArticleInline } from '@motorent/contracts/article-body';
import type { ShopValueRef } from '@motorent/contracts/shop-values';

/** The text of a run of inline nodes: marks dropped, a shop value as the caller writes it. */
export function inlineText(
  nodes: readonly ArticleInline[],
  values: (ref: ShopValueRef) => string,
): string {
  return nodes
    .map((node) => {
      switch (node.type) {
        case 'text':
          return node.text;
        case 'hardBreak':
          return ' ';
        case 'shopValue':
          return values(node.attrs);
      }
    })
    .join('');
}

/** The words of one block; a list or a callout joins the words of what is inside with a space. */
function blockText(block: ArticleBlock, values: (ref: ShopValueRef) => string): string {
  switch (block.type) {
    case 'paragraph':
    case 'heading':
      return inlineText(block.content ?? [], values);
    case 'bulletList':
    case 'orderedList':
      return block.content
        .flatMap((item) => item.content)
        .map((child) => blockText(child, values))
        .filter((text) => text !== '')
        .join(' ');
    case 'callout':
      return block.content
        .map((child) => blockText(child, values))
        .filter((text) => text !== '')
        .join(' ');
    case 'image':
    case 'video':
    case 'map':
    case 'chatButtons':
      return '';
  }
}

/**
 * The words of some blocks, one line for each top-level block (headings and paragraphs, lists,
 * callouts); images give nothing. A shop value is written by `values`, which knows the language.
 */
export function plainText(
  blocks: readonly ArticleBlock[],
  values: (ref: ShopValueRef) => string,
): string {
  return blocks
    .map((block) => blockText(block, values))
    .filter((text) => text.trim() !== '')
    .join('\n');
}
