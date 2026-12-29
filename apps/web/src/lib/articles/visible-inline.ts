import type { ArticleInline } from '@motorent/contracts/article-body';

/** A line of inline nodes shows something: a word, or a number from the shop (not blanks only). */
export function hasVisibleInline(content: readonly ArticleInline[]): boolean {
  return content.some((node) =>
    node.type === 'text' ? node.text.trim() !== '' : node.type === 'shopValue',
  );
}
