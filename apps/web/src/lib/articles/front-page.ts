import type { GuideTopic } from '@motorent/contracts/articles';
import type { PublicArticleEntry } from '@motorent/contracts/public-articles';

export interface FrontPage {
  /** The newest guide with a cover, else the newest. */
  lead: PublicArticleEntry;
  /** The other guides with a cover, newest first. */
  photos: PublicArticleEntry[];
  /**
   * The guides without a cover, by topic: the topic with the newest guide first, the guides
   * without a topic last.
   */
  colours: { topic: GuideTopic | null; entries: PublicArticleEntry[] }[];
}

/** When the guide first went on the web; one the api does not date counts as the oldest. */
function firstPublishedTime(entry: PublicArticleEntry): number {
  return entry.firstPublishedAt === null ? 0 : Date.parse(entry.firstPublishedAt);
}

/**
 * A copy of the guides, the most recently first published first. Guides of the same moment, and
 * guides the api does not date, keep the order given.
 */
export function newestFirst(entries: readonly PublicArticleEntry[]): PublicArticleEntry[] {
  return [...entries].sort((a, b) => firstPublishedTime(b) - firstPublishedTime(a));
}

/** The guides by topic, in the order each topic first appears; those without a topic last. */
function byTopic(entries: readonly PublicArticleEntry[]): FrontPage['colours'] {
  const groups = new Map<GuideTopic | null, PublicArticleEntry[]>();
  for (const entry of entries) {
    const group = groups.get(entry.topic);
    if (group) group.push(entry);
    else groups.set(entry.topic, [entry]);
  }
  return [...groups]
    .map(([topic, grouped]) => ({ topic, entries: grouped }))
    .sort((a, b) => Number(a.topic === null) - Number(b.topic === null));
}

/**
 * How the guides of one language fill the front page, each of them exactly once. It needs at least
 * one guide: the page shows something else without any.
 */
export function frontPage(entries: readonly PublicArticleEntry[]): FrontPage {
  const newest = newestFirst(entries);
  const lead = newest.find((entry) => entry.cover !== null) ?? newest[0];
  if (lead === undefined) throw new RangeError('A front page needs at least one guide');
  const others = newest.filter((entry) => entry !== lead);
  return {
    lead,
    photos: others.filter((entry) => entry.cover !== null),
    colours: byTopic(others.filter((entry) => entry.cover === null)),
  };
}
