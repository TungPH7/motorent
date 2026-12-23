import type { ArticleBlock, ArticleBody, ArticleInline } from '@motorent/contracts/article-body';
import { isLocale } from '~/config/i18n';
import type { ArticlePhoto } from '~/lib/photos/article-photos';

export type ArticleImageNode = Extract<ArticleBlock, { type: 'image' }>;
export type ArticleVideoNode = Extract<ArticleBlock, { type: 'video' }>;

/** A block that draws a picture of its own: an image, or a video's cover. */
export type ArticleVisualNode = ArticleImageNode | ArticleVideoNode;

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

function visualsOf(blocks: readonly ArticleBlock[]): ArticleVisualNode[] {
  return blocks.flatMap((block) => {
    if (block.type === 'image' || block.type === 'video') return [block];
    if (block.type === 'callout') return visualsOf(block.content);
    return [];
  });
}

/**
 * The first picture of the body the page will draw, in reading order: an image whose photo is
 * known, or a video's cover. The only one fetched at once.
 */
export function firstDrawnImage(
  body: ArticleBody,
  photos: Record<string, ArticlePhoto>,
): ArticleVisualNode | undefined {
  return visualsOf(body.content).find(
    (visual) => visual.type === 'video' || photos[visual.attrs.photoId] !== undefined,
  );
}

/** A line of inline nodes shows something: a word, or a number from the shop (not blanks only). */
export function hasVisibleInline(content: readonly ArticleInline[]): boolean {
  return content.some((node) =>
    node.type === 'text' ? node.text.trim() !== '' : node.type === 'shopValue',
  );
}
