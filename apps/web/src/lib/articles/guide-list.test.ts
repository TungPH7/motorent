// @vitest-environment node
import type { PublicArticleEntry } from '@motorent/contracts/public-articles';
import { HttpResponse, http } from 'msw';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiUrl, articleEntryFixture } from '~/testing/msw/public-api';
import { server } from '~/testing/msw/server';
import { GUIDES_PER_PAGE } from './guide-pages';

beforeEach(() => {
  vi.resetModules();
  vi.doMock('next/headers', () => ({ draftMode: () => Promise.resolve({ isEnabled: false }) }));
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

const load = async () => (await import('./guide-list')).loadGuideList;
const publish = (entries: PublicArticleEntry[]) =>
  server.use(http.get(apiUrl('/articles'), () => HttpResponse.json({ data: entries })));
const guide = (day: number, overrides: Partial<PublicArticleEntry> = {}) =>
  articleEntryFixture({
    slug: `day-${day}`,
    topic: 'ROAD_TRIPS',
    firstPublishedAt: new Date(Date.UTC(2026, 11, day)).toISOString(),
    ...overrides,
  });
const slugs = (entries: readonly PublicArticleEntry[] | undefined) =>
  entries?.map(({ slug }) => slug);

describe('loadGuideList', () => {
  it('has the guides of the language, the most recently first published first', async () => {
    // The 2nd was put on the web again later: that does not make it news.
    publish([
      guide(2, { publishedAt: '2026-12-28T00:00:00.000Z' }),
      guide(5),
      guide(9, { locale: 'vi' }),
      guide(4, { kind: 'PAGE' }),
    ]);
    const list = await (await load())({ locale: 'en', page: 1 });
    expect(slugs(list?.items)).toEqual(['day-5', 'day-2']);
    expect(list).toMatchObject({ page: 1, pages: 1 });
    expect(slugs(list?.guides)).toEqual(['day-5', 'day-2']);
  });

  it('cuts it into pages of twelve', async () => {
    publish(Array.from({ length: GUIDES_PER_PAGE + 2 }, (_, index) => guide(index + 1)));
    const read = await load();
    const second = await read({ locale: 'en', page: 2 });
    expect(slugs(second?.items)).toEqual(['day-2', 'day-1']);
    expect(second).toMatchObject({ page: 2, pages: 2 });
    expect(second?.guides).toHaveLength(GUIDES_PER_PAGE + 2);
    expect(await read({ locale: 'en', page: 3 })).toBeNull();
  });

  it('keeps to one topic when asked, and still knows the other guides', async () => {
    publish([guide(1), guide(2, { topic: 'LICENCE_LAW' }), guide(3, { topic: null })]);
    const read = await load();
    const list = await read({ locale: 'en', page: 1, topic: 'LICENCE_LAW' });
    expect(slugs(list?.items)).toEqual(['day-2']);
    expect(list?.guides).toHaveLength(3);
    expect(await read({ locale: 'en', page: 1, topic: 'FOOD_OUT' })).toBeNull();
  });

  it('is null where the language has no guide', async () => {
    publish([guide(1, { locale: 'vi' })]);
    expect(await (await load())({ locale: 'en', page: 1 })).toBeNull();
  });

  it('takes a cover the site may not serve for no cover, so no frame stays empty', async () => {
    publish([
      guide(1, {
        cover: { url: 'https://elsewhere.test/articles/x/1.jpg', width: null, height: null },
      }),
      guide(2, {
        cover: { url: 'https://photos.test/public/articles/x/2.jpg', width: 960, height: 540 },
      }),
    ]);
    const list = await (await load())({ locale: 'en', page: 1 });
    expect(list?.items.map(({ cover }) => cover !== null)).toEqual([true, false]);
  });

  it('throws when the api never answered, so the error page shows and not a 404', async () => {
    server.use(http.get(apiUrl('/articles'), () => HttpResponse.error()));
    await expect((await load())({ locale: 'en', page: 1 })).rejects.toThrow(/never read/);
  });
});
