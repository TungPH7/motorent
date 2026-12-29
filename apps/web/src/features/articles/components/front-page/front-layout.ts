import type { PublicArticleEntry } from '@motorent/contracts/public-articles';
import type { FrontPage } from '~/lib/articles/front-page';

/** The guides of one topic without a photo: a page printed in the topic's colour. */
export type ColourGroup = FrontPage['colours'][number];

/** How many guides of one colour still stand beside the lead without leaving a hole under it. */
export const BESIDE_LIMIT = 4;
const STORIES_BESIDE = 2;

export interface FrontLayout {
  lead: PublicArticleEntry;
  /** Beside the lead: a page of colour, else up to two photo stories, else nothing. */
  colour: ColourGroup | null;
  stories: PublicArticleEntry[];
  /** Under it: the other photo stories, then the other colours, two in a row. */
  photoRows: PublicArticleEntry[][];
  colourRows: ColourGroup[][];
}

function inPairs<T>(items: readonly T[]): T[][] {
  return Array.from({ length: Math.ceil(items.length / 2) }, (_, row) =>
    items.slice(row * 2, row * 2 + 2),
  );
}

/** Where each guide of a front page stands on a wide sheet; a phone shows them in this order. */
export function frontLayout({ lead, photos, colours }: FrontPage): FrontLayout {
  const [first] = colours;
  const colour = first && first.entries.length <= BESIDE_LIMIT ? first : null;
  const beside = colour ? 0 : STORIES_BESIDE;
  return {
    lead,
    colour,
    stories: photos.slice(0, beside),
    photoRows: inPairs(photos.slice(beside)),
    colourRows: inPairs(colours.slice(colour ? 1 : 0)),
  };
}
