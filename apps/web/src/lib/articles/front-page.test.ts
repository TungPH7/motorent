import { GUIDE_TOPICS, type GuideTopic } from '@motorent/contracts/articles';
import type { PublicArticleEntry } from '@motorent/contracts/public-articles';
import { describe, expect, it } from 'vitest';
import { articleEntryFixture } from '~/testing/msw/public-api';
import { frontPage, newestFirst, type FrontPage } from './front-page';

const COVER = { url: 'https://photos.test/public/cover.jpg', width: 1200, height: 800 };

/** A guide first published on a day of December 2026, or with no such date (null). */
function guide(
  id: string,
  day: number | null,
  overrides: Partial<PublicArticleEntry> = {},
): PublicArticleEntry {
  const firstPublishedAt =
    day === null ? null : `2026-12-${String(day).padStart(2, '0')}T03:00:00.000Z`;
  return articleEntryFixture({ id, firstPublishedAt, ...overrides });
}

const ids = (entries: readonly PublicArticleEntry[]) => entries.map((entry) => entry.id);

const colourIds = (page: FrontPage) =>
  page.colours.map(({ topic, entries }) => ({ topic, ids: ids(entries) }));

describe('newestFirst', () => {
  it('orders by the day a guide was first published, not the day of its last edition', () => {
    const entries = [
      guide('old', 1, { publishedAt: '2026-12-29T03:00:00.000Z' }),
      guide('new', 3, { publishedAt: '2026-12-03T03:00:00.000Z' }),
      guide('middle', 2),
    ];

    expect(ids(newestFirst(entries))).toEqual(['new', 'middle', 'old']);
    expect(ids(entries)).toEqual(['old', 'new', 'middle']);
  });

  it('keeps the order given for guides of the same moment', () => {
    expect(ids(newestFirst([guide('b', 5), guide('a', 5), guide('c', 5)]))).toEqual([
      'b',
      'a',
      'c',
    ]);
  });

  it('keeps the order given when the api dates none', () => {
    const entries = [guide('b', null), guide('a', null), guide('c', null)];

    expect(ids(newestFirst(entries))).toEqual(['b', 'a', 'c']);
  });

  it('puts the undated after the dated, in the order given', () => {
    const entries = [guide('x', null), guide('old', 1), guide('y', null), guide('new', 2)];

    expect(ids(newestFirst(entries))).toEqual(['new', 'old', 'x', 'y']);
  });
});

describe('frontPage', () => {
  it('leads with the newest guide that has a cover, even when a newer one has none', () => {
    const page = frontPage([
      guide('plain', 9),
      guide('older-photo', 2, { cover: COVER }),
      guide('newer-photo', 5, { cover: COVER }),
      guide('oldest-photo', 1, { cover: COVER }),
    ]);

    expect(page.lead.id).toBe('newer-photo');
    expect(ids(page.photos)).toEqual(['older-photo', 'oldest-photo']);
    expect(colourIds(page)).toEqual([{ topic: null, ids: ['plain'] }]);
  });

  it('leads with the newest guide when none has a cover', () => {
    const page = frontPage([
      guide('old', 1, { topic: 'FOOD_OUT' }),
      guide('new', 2, { topic: 'FOOD_OUT' }),
    ]);

    expect(page.lead.id).toBe('new');
    expect(page.photos).toEqual([]);
    expect(colourIds(page)).toEqual([{ topic: 'FOOD_OUT', ids: ['old'] }]);
  });

  it('groups the guides without a cover by topic, the topic with the newest first', () => {
    const page = frontPage([
      guide('lead', 20, { cover: COVER }),
      guide('none', 19),
      guide('road-old', 2, { topic: 'ROAD_TRIPS' }),
      guide('food', 8, { topic: 'FOOD_OUT' }),
      guide('licence', 5, { topic: 'LICENCE_LAW' }),
      guide('road-new', 9, { topic: 'ROAD_TRIPS' }),
    ]);

    expect(colourIds(page)).toEqual([
      { topic: 'ROAD_TRIPS', ids: ['road-new', 'road-old'] },
      { topic: 'FOOD_OUT', ids: ['food'] },
      { topic: 'LICENCE_LAW', ids: ['licence'] },
      { topic: null, ids: ['none'] },
    ]);
  });

  it('is only the lead for a single guide', () => {
    const only = guide('only', 1);

    expect(frontPage([only])).toEqual({ lead: only, photos: [], colours: [] });
  });

  it('cannot be laid out without a guide', () => {
    expect(() => frontPage([])).toThrow(RangeError);
  });

  it('shows every guide exactly once, the same each time, over every mix', () => {
    const topics: readonly (GuideTopic | null)[] = [...GUIDE_TOPICS, null];
    const kinds = topics.flatMap((topic) => [
      { topic, cover: null },
      { topic, cover: COVER },
    ]);
    const days = [2, 9, null, 2];
    let mixes: PublicArticleEntry[][] = [[]];
    for (const [index, day] of days.entries()) {
      mixes = mixes.flatMap((mix) => kinds.map((kind) => [...mix, guide(`g${index}`, day, kind)]));
      for (const mix of mixes) {
        const before = ids(mix);
        const page = frontPage(mix);
        const shown = [
          page.lead,
          ...page.photos,
          ...page.colours.flatMap(({ entries }) => entries),
        ];
        const problems = [
          ids(shown).sort().join() !== [...before].sort().join() && 'lost or repeated',
          ids(mix).join() !== before.join() && 'input changed',
          JSON.stringify(frontPage(mix)) !== JSON.stringify(page) && 'not stable',
          page.photos.some((entry) => entry.cover === null) && 'photo without cover',
          page.colours.some(
            ({ topic, entries }) =>
              entries.length === 0 ||
              entries.some((entry) => entry.cover !== null || entry.topic !== topic),
          ) && 'wrong group',
          new Set(page.colours.map(({ topic }) => topic)).size !== page.colours.length &&
            'topic twice',
          page.colours.findIndex(({ topic }) => topic === null) !== -1 &&
            page.colours.at(-1)?.topic !== null &&
            'no-topic group not last',
        ].filter(Boolean);
        if (problems.length > 0) expect({ mix, problems }).toBeNull();
      }
    }
    expect(mixes).toHaveLength(kinds.length ** days.length);
  });
});
