import { GUIDE_TOPICS } from '@motorent/contracts/articles';
import { describe, expect, it } from 'vitest';
import { articleEntryFixture } from '~/testing/msw/public-api';
import { TOPIC_SLUGS, topicCounts, topicOfSlug } from './guide-topics';

describe('TOPIC_SLUGS', () => {
  it('names each topic in its address', () => {
    expect(TOPIC_SLUGS).toEqual({
      ROAD_TRIPS: 'road-trips',
      LICENCE_LAW: 'licence-and-law',
      RENTING_RIDING: 'renting-and-riding',
      FOOD_OUT: 'food-and-going-out',
    });
  });

  it('reads back to the topic it names', () => {
    for (const topic of GUIDE_TOPICS) expect(topicOfSlug(TOPIC_SLUGS[topic])).toBe(topic);
  });

  it.each(['', 'ROAD_TRIPS', 'Road-Trips', 'page', 'constructor', '__proto__'])(
    'knows no topic "%s"',
    (slug) => {
      expect(topicOfSlug(slug)).toBeNull();
    },
  );
});

describe('topicCounts', () => {
  it('counts the guides of each topic that has one, in the fixed order of the topics', () => {
    const entries = (['FOOD_OUT', null, 'ROAD_TRIPS', 'FOOD_OUT'] as const).map((topic) =>
      articleEntryFixture({ topic }),
    );

    expect(topicCounts(entries)).toEqual([
      { topic: 'ROAD_TRIPS', count: 1 },
      { topic: 'FOOD_OUT', count: 2 },
    ]);
  });

  it('is empty without a guide that has a topic', () => {
    expect(topicCounts([])).toEqual([]);
    expect(topicCounts([articleEntryFixture({ topic: null })])).toEqual([]);
  });
});
