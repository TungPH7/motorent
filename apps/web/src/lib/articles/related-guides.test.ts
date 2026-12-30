import type { PublicArticleEntry } from '@motorent/contracts/public-articles';
import { describe, expect, it } from 'vitest';
import { articleEntryFixture } from '~/testing/msw/public-api';
import { relatedGuides } from './related-guides';

const guide = (
  id: string,
  day: number,
  topic: PublicArticleEntry['topic'] = 'ROAD_TRIPS',
  rest: Partial<PublicArticleEntry> = {},
) =>
  articleEntryFixture({
    id,
    slug: id,
    topic,
    firstPublishedAt: `2026-12-${String(day).padStart(2, '0')}T03:00:00.000Z`,
    ...rest,
  });
const ids = (entries: PublicArticleEntry[], of: PublicArticleEntry) =>
  relatedGuides(entries, of).map(({ id }) => id);

describe('relatedGuides', () => {
  const here = guide('here', 10);

  it('gives two guides of the same topic, the newest first, never the guide itself', () => {
    expect(ids([guide('a', 1), here, guide('b', 20), guide('c', 5)], here)).toEqual(['b', 'c']);
  });

  it('fills up with the newest of the other topics', () => {
    const others = [guide('food', 2, 'FOOD_OUT'), guide('law', 3, 'LICENCE_LAW'), guide('a', 1)];
    expect(ids([...others, here], here)).toEqual(['a', 'law']);
  });

  it('gives the newest of all for a guide without a topic', () => {
    const plain = guide('plain', 10, null);
    expect(ids([guide('old', 1, null), guide('a', 5), guide('b', 6), plain], plain)).toEqual([
      'b',
      'a',
    ]);
  });

  it('keeps to the guides of the same language', () => {
    expect(
      ids(
        [guide('vi', 20, 'ROAD_TRIPS', { locale: 'vi' }), guide('faq', 21, null, { kind: 'PAGE' })],
        here,
      ),
    ).toEqual([]);
  });

  it('knows the guide by its id: its Vietnamese tab is no other guide', () => {
    expect(ids([guide('here', 9, 'ROAD_TRIPS', { slug: 'former' })], here)).toEqual([]);
  });
});
