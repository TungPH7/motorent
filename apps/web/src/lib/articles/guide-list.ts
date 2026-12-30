import 'server-only';
import type { GuideTopic } from '@motorent/contracts/articles';
import type { PublicArticleEntry } from '@motorent/contracts/public-articles';
import type { Locale } from '~/config/i18n';
import { getGuideEntriesOrThrow, guideEntriesOf } from '~/lib/api/articles-data';
import { articleCover } from '~/lib/photos/article-photos';
import { newestFirst } from './front-page';
import { guidePage } from './guide-pages';

/** One page of the guides of a language, or of those of one topic. */
export interface GuideList {
  /** Every guide of the language, the most recently first published first. */
  guides: PublicArticleEntry[];
  /** Those on this page, in the same order. */
  items: PublicArticleEntry[];
  page: number;
  pages: number;
}

export interface GuideListQuery {
  locale: Locale;
  page: number;
  /** The one topic the page is about; every guide without it. */
  topic?: GuideTopic | undefined;
}

/** A cover the site may not serve is no cover: the page leaves it no empty frame. */
export const withServedCover = (entry: PublicArticleEntry): PublicArticleEntry => ({
  ...entry,
  cover: articleCover(entry.cover) === null ? null : entry.cover,
});

/**
 * A page that lists guides, for the routes of the guides: null (a 404) when the language has no
 * such page. A list the api has never answered throws, so the error page shows instead.
 */
export async function loadGuideList({
  locale,
  page,
  topic,
}: GuideListQuery): Promise<GuideList | null> {
  const guides = newestFirst(guideEntriesOf(await getGuideEntriesOrThrow(), locale)).map(
    withServedCover,
  );
  const listed = topic === undefined ? guides : guides.filter((entry) => entry.topic === topic);
  const found = guidePage(listed, page);
  return found && { guides, ...found };
}
