import type { ArticleBlock, ArticleBody, ArticleInline } from '@motorent/contracts/article-body';
import { isLocale } from '~/config/i18n';
import type { ArticlePhoto } from '~/lib/photos/article-photos';

export type ArticleImageNode = Extract<ArticleBlock, { type: 'image' }>;

/** How a link of the body is drawn: through the language-aware Link, or as a plain <a>. */
export type LinkKind = 'internal' | 'external' | 'plain';

/**
 * A path on this site without a language is a page of the site (the Link adds the language); one
 * that already names a language is left as written. http(s) goes off the site; mailto and tel
 * are plain.
 */
export function linkKind(href: string): LinkKind {
  if (/^https?:\/\//i.test(href)) return 'external';
  if (!href.startsWith('/')) return 'plain';
  const first = href.split(/[/?#]/)[1] ?? '';
  return isLocale(first) ? 'plain' : 'internal';
}

function imagesOf(blocks: readonly ArticleBlock[]): ArticleImageNode[] {
  return blocks.flatMap((block) => {
    if (block.type === 'image') return [block];
    if (block.type === 'callout') return imagesOf(block.content);
    return [];
  });
}

/** The first image of the body the page will draw: the only one fetched at once. */
export function firstDrawnImage(
  body: ArticleBody,
  photos: Record<string, ArticlePhoto>,
): ArticleImageNode | undefined {
  return imagesOf(body.content).find((image) => photos[image.attrs.photoId] !== undefined);
}

/** A line of inline nodes shows something: a word, or a number from the shop (not blanks only). */
export function hasVisibleInline(content: readonly ArticleInline[]): boolean {
  return content.some((node) =>
    node.type === 'text' ? node.text.trim() !== '' : node.type === 'shopValue',
  );
}
