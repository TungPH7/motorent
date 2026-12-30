import type { GuideTopic } from '@motorent/contracts/articles';
import type { PublicArticleEntry } from '@motorent/contracts/public-articles';
import { describe, expect, it } from 'vitest';
import type { FrontPage } from '~/lib/articles/front-page';
import { articleEntryFixture } from '~/testing/msw/public-api';
import { BESIDE_LIMIT, frontLayout } from './front-layout';

const entry = (slug: string) => articleEntryFixture({ slug });
const entries = (prefix: string, count: number) =>
  Array.from({ length: count }, (_, index) => entry(`${prefix}${index + 1}`));
const colour = (topic: GuideTopic | null, count: number) => ({
  topic,
  entries: entries(`${topic}-`, count),
});
const front = (photos: number, colours: FrontPage['colours'] = []): FrontPage => ({
  lead: entry('lead'),
  photos: entries('photo-', photos),
  colours,
});
const slugs = (rows: readonly (readonly PublicArticleEntry[])[]) =>
  rows.map((row) => row.map(({ slug }) => slug));

describe('frontLayout', () => {
  it('stands the first colour beside the lead, and the others in pairs', () => {
    const [law, rent, food, none] = [
      colour('LICENCE_LAW', 3),
      colour('RENTING_RIDING', 3),
      colour('FOOD_OUT', 2),
      colour(null, 1),
    ];
    const layout = frontLayout(front(2, [law, rent, food, none]));
    expect(layout.colour).toBe(law);
    expect(layout.stories).toEqual([]);
    expect(slugs(layout.photoRows)).toEqual([['photo-1', 'photo-2']]);
    expect(layout.colourRows).toEqual([[rent, food], [none]]);
  });

  it('stands two photo stories beside the lead when there is no colour', () => {
    const layout = frontLayout(front(5));
    expect(layout.colour).toBeNull();
    expect(slugs([layout.stories])).toEqual([['photo-1', 'photo-2']]);
    expect(slugs(layout.photoRows)).toEqual([['photo-3', 'photo-4'], ['photo-5']]);
  });

  it('leaves a lone guide the whole row', () => {
    expect(frontLayout(front(0))).toMatchObject({
      colour: null,
      stories: [],
      photoRows: [],
      colourRows: [],
    });
  });

  it('gives a colour with too many guides to stand beside the lead a row of its own', () => {
    const long = colour('LICENCE_LAW', BESIDE_LIMIT + 1);
    const short = colour('FOOD_OUT', 1);
    const layout = frontLayout(front(2, [long, short]));
    expect(layout.colour).toBeNull();
    expect(slugs([layout.stories])).toEqual([['photo-1', 'photo-2']]);
    expect(layout.colourRows).toEqual([[long, short]]);
  });
});
