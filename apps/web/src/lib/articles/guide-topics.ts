import { GUIDE_TOPICS, type GuideTopic } from '@motorent/contracts/articles';
import type { PublicArticleEntry } from '@motorent/contracts/public-articles';

/** The address of each topic's page, the same in every language (see ROUTES). */
export const TOPIC_SLUGS: Record<GuideTopic, string> = {
  ROAD_TRIPS: 'road-trips',
  LICENCE_LAW: 'licence-and-law',
  RENTING_RIDING: 'renting-and-riding',
  FOOD_OUT: 'food-and-going-out',
};

/** The topic an address names, the reverse of TOPIC_SLUGS; null when it names none. */
export function topicOfSlug(slug: string): GuideTopic | null {
  return GUIDE_TOPICS.find((topic) => TOPIC_SLUGS[topic] === slug) ?? null;
}

/** How many guides each topic has, in the order of GUIDE_TOPICS; topics without one are left out. */
export function topicCounts(
  entries: readonly PublicArticleEntry[],
): { topic: GuideTopic; count: number }[] {
  return GUIDE_TOPICS.map((topic) => ({
    topic,
    count: entries.filter((entry) => entry.topic === topic).length,
  })).filter(({ count }) => count > 0);
}
