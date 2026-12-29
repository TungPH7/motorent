import type { ArticleBlock, ArticleBody } from '@motorent/contracts/article-body';
import type { PublicArticle } from '@motorent/contracts/public-articles';
import { articleCover, type ArticlePhoto } from '~/lib/photos/article-photos';
import { hasVisibleInline } from './visible-inline';

/** The photo over a guide, and its words where they are not in the body below. */
export interface LeadPhoto extends ArticlePhoto {
  /** Empty where the body shows the same photo with its words. */
  alt: string;
  caption: string;
}

export interface GuideLead {
  /** Null for a guide without a photo the site may serve. */
  cover: LeadPhoto | null;
  /** The body under it. */
  body: ArticleBody;
}

/** The page draws the block: not an empty line, nor a photo the article no longer has. */
function isDrawn(block: ArticleBlock, photos: PublicArticle['photos']): boolean {
  switch (block.type) {
    case 'paragraph':
    case 'heading':
      return hasVisibleInline(block.content ?? []);
    case 'image':
      return photos[block.attrs.photoId] !== undefined;
    default:
      return true;
  }
}

/**
 * What stands at the top of a guide and what under it. The api's cover is the first photo of the
 * body: a body that opens with it gives it to the top, with its words, and does not show it again.
 */
export function guideLead({
  body,
  photos,
  cover,
}: Pick<PublicArticle, 'body' | 'photos' | 'cover'>): GuideLead {
  const photo = articleCover(cover);
  if (photo === null) return { cover: null, body };
  const first = body.content.find((block) => isDrawn(block, photos));
  if (first?.type !== 'image' || photos[first.attrs.photoId]?.url !== cover?.url) {
    return { cover: { ...photo, alt: '', caption: '' }, body };
  }
  const { alt, caption } = first.attrs;
  return {
    cover: { ...photo, alt, caption },
    body: { ...body, content: body.content.filter((block) => block !== first) },
  };
}
