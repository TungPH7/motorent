import type { ArticleBlock, ArticleBody } from '@motorent/contracts/article-body';
import type { PublicArticle } from '@motorent/contracts/public-articles';
import { articleCover, type ArticlePhoto } from '~/lib/photos/article-photos';

/** The photo over a guide, and its words where they are not in the body below. */
export interface LeadPhoto extends ArticlePhoto {
  /** Empty where a note in the body shows the same photo with its words. */
  alt: string;
  caption: string;
}

export interface GuideLead {
  /** Null for a guide without a photo the site may serve. */
  cover: LeadPhoto | null;
  /** The body under it. */
  body: ArticleBody;
}

/**
 * What stands at the top of a guide and what under it. The api's cover is the first photo of the
 * body: it goes to the top with its words, wherever it stands, and the body does not show it again.
 */
export function guideLead({
  body,
  photos,
  cover,
}: Pick<PublicArticle, 'body' | 'photos' | 'cover'>): GuideLead {
  const photo = articleCover(cover);
  if (photo === null) return { cover: null, body };
  const isCover = (block: ArticleBlock) =>
    block.type === 'image' && photos[block.attrs.photoId]?.url === cover?.url;
  const own = body.content.find(isCover);
  // A photo inside a note stays there: the note was written round it.
  if (own?.type !== 'image') return { cover: { ...photo, alt: '', caption: '' }, body };
  const { alt, caption } = own.attrs;
  return {
    cover: { ...photo, alt, caption },
    body: { ...body, content: body.content.filter((block) => block !== own) },
  };
}
