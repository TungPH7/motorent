import type { ArticleBlock, ArticleBody } from '@motorent/contracts/article-body';
import type { PublicArticle } from '@motorent/contracts/public-articles';
import { articleCover, type ArticlePhoto } from '~/lib/photos/article-photos';

/** The photo over a guide, with the words it has in the body. */
export interface LeadPhoto extends ArticlePhoto {
  /** Empty for a photo the body does not show. */
  alt: string;
  caption: string;
}

export interface GuideLead {
  /** Null for a guide without a photo the site may serve. */
  cover: LeadPhoto | null;
  /** The body under it. */
  body: ArticleBody;
}

type ImageBlock = Extract<ArticleBlock, { type: 'image' }>;

/**
 * The first photo of the blocks that `isCover` names, and the blocks without it. One inside a note is
 * taken out of the note, and a note with nothing else in it goes too.
 */
function takeCover(blocks: readonly ArticleBlock[], isCover: (block: ImageBlock) => boolean) {
  for (const [index, block] of blocks.entries()) {
    const around = (...rest: ArticleBlock[]) => blocks.toSpliced(index, 1, ...rest);
    if (block.type === 'image' && isCover(block)) return { image: block, blocks: around() };
    if (block.type !== 'callout') continue;
    const image = block.content.find((part) => part.type === 'image' && isCover(part));
    if (image?.type !== 'image') continue;
    const content = block.content.filter((part) => part !== image);
    return { image, blocks: content.length > 0 ? around({ ...block, content }) : around() };
  }
  return null;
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
  const own = takeCover(body.content, ({ attrs }) => photos[attrs.photoId]?.url === cover?.url);
  if (own === null) return { cover: { ...photo, alt: '', caption: '' }, body };
  const { alt, caption } = own.image.attrs;
  return { cover: { ...photo, alt, caption }, body: { ...body, content: own.blocks } };
}
