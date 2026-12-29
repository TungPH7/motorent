import type { ArticleBlock, ArticleBody } from '@motorent/contracts/article-body';
import type { GuideHeading } from '~/lib/articles/headings';

/** Where a heading of the body stands in the page's outline. */
export interface HeadingPlace {
  as: 'h2' | 'h3';
  id: string | undefined;
}

/**
 * The tag and the id of each heading. The page's title is its one level 1: a level 3 heading before
 * the first level 2 would skip a level, so it is a level 2 for the outline and keeps its size.
 */
export function headingPlaces(
  body: ArticleBody,
  headings: readonly GuideHeading[],
): Map<ArticleBlock, HeadingPlace> {
  const ids = new Map(headings.map(({ block, id }) => [block, id]));
  const places = new Map<ArticleBlock, HeadingPlace>();
  let inSection = false;
  for (const block of body.content) {
    if (block.type !== 'heading') continue;
    const id = ids.get(block);
    // Only a heading that shows something, one of `headings`, opens a section.
    inSection ||= id !== undefined;
    places.set(block, { as: block.attrs.level === 3 && inSection ? 'h3' : 'h2', id });
  }
  return places;
}
