// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getArticleEntries } from '~/lib/api/articles-data';
import { getBikeModels } from '~/lib/api/site-data';
import { articleEntryFixture, bikeModelFixture } from '~/testing/msw/public-api';
import sitemap from './sitemap';

vi.mock('~/lib/api/site-data', () => ({ getBikeModels: vi.fn() }));
vi.mock('~/lib/api/articles-data', () => ({ getArticleEntries: vi.fn() }));

beforeEach(() => {
  vi.mocked(getBikeModels).mockResolvedValue([bikeModelFixture({ slug: 'honda-lead' })]);
  vi.mocked(getArticleEntries).mockResolvedValue([]);
});

describe('sitemap.xml', () => {
  it('lists every page and model in every language, with alternates', async () => {
    const entries = await sitemap();
    const urls = entries.map((entry) => entry.url);
    expect(urls).toHaveLength(5 * 6);
    expect(urls).toEqual(
      expect.arrayContaining([
        'https://site.test/en',
        'https://site.test/ko/bikes',
        'https://site.test/fr/prices',
        'https://site.test/ja/privacy',
        'https://site.test/zh/bikes/honda-lead',
        'https://site.test/vi/bikes/honda-lead',
      ]),
    );
    expect(
      entries.find((entry) => entry.url === 'https://site.test/ko/prices')?.alternates,
    ).toEqual({
      languages: {
        en: 'https://site.test/en/prices',
        ko: 'https://site.test/ko/prices',
        fr: 'https://site.test/fr/prices',
        'zh-Hans': 'https://site.test/zh/prices',
        ja: 'https://site.test/ja/prices',
        vi: 'https://site.test/vi/prices',
        'x-default': 'https://site.test/en/prices',
      },
    });
  });

  it('lists the CMS pages only in the languages they are published in, with those alternates', async () => {
    vi.mocked(getArticleEntries).mockResolvedValue([
      articleEntryFixture({ kind: 'PAGE', page: 'ABOUT', locale: 'vi', slug: '', alternates: {} }),
      articleEntryFixture({ kind: 'PAGE', page: 'ABOUT', locale: 'ko', slug: '', alternates: {} }),
    ]);
    const entries = await sitemap();
    const urls = entries.map((entry) => entry.url);
    expect(urls).toContain('https://site.test/vi/about');
    expect(urls).toContain('https://site.test/ko/about');
    expect(urls).not.toContain('https://site.test/en/about');
    expect(urls.some((url) => url.endsWith('/faq'))).toBe(false);
    expect(urls).toContain('https://site.test/en/privacy');
    expect(entries.find((entry) => entry.url === 'https://site.test/vi/about')?.alternates).toEqual(
      {
        languages: {
          ko: 'https://site.test/ko/about',
          vi: 'https://site.test/vi/about',
          'x-default': 'https://site.test/ko/about',
        },
      },
    );
  });

  it('still lists the pages when the api has no models', async () => {
    vi.mocked(getBikeModels).mockResolvedValue([]);
    const urls = (await sitemap()).map((entry) => entry.url);
    expect(urls).toHaveLength(4 * 6);
    expect(urls).toContain('https://site.test/vi/bikes');
  });

  it('lists the guides in the languages they are published in, with their own alternates', async () => {
    vi.mocked(getArticleEntries).mockResolvedValue([
      articleEntryFixture({
        slug: 'riding',
        alternates: { en: 'riding', vi: 'chay-xe' },
      }),
      articleEntryFixture({
        locale: 'vi',
        slug: 'chay-xe',
        alternates: { en: 'riding', vi: 'chay-xe' },
      }),
    ]);
    const entries = await sitemap();
    const urls = entries.map((entry) => entry.url);
    expect(urls).toContain('https://site.test/en/guides/riding');
    expect(urls).toContain('https://site.test/vi/guides/chay-xe');
    expect(urls.some((url) => url.startsWith('https://site.test/ko/guides'))).toBe(false);
    expect(urls).toContain('https://site.test/en/guides');
    expect(urls).toContain('https://site.test/vi/guides');
    expect(urls).not.toContain('https://site.test/ko/guides');
    expect(
      entries.find((entry) => entry.url === 'https://site.test/en/guides/riding')?.alternates,
    ).toEqual({
      languages: {
        en: 'https://site.test/en/guides/riding',
        vi: 'https://site.test/vi/guides/chay-xe',
        'x-default': 'https://site.test/en/guides/riding',
      },
    });
    expect(
      entries.find((entry) => entry.url === 'https://site.test/vi/guides')?.alternates,
    ).toEqual({
      languages: {
        en: 'https://site.test/en/guides',
        vi: 'https://site.test/vi/guides',
        'x-default': 'https://site.test/en/guides',
      },
    });
  });

  it('lists each page of the guides and of their topics, where a language has it', async () => {
    const roads = (locale: 'en' | 'vi', count: number) =>
      Array.from({ length: count }, (_, index) =>
        articleEntryFixture({ locale, topic: 'ROAD_TRIPS', slug: `${locale}-${index}` }),
      );
    vi.mocked(getArticleEntries).mockResolvedValue([...roads('en', 13), ...roads('vi', 1)]);
    const entries = await sitemap();
    const lists = entries.filter(({ url }) => /\/guides(\/page|\/topics|$)/.test(url));
    expect(lists.map(({ url }) => url)).toEqual([
      'https://site.test/en/guides',
      'https://site.test/vi/guides',
      'https://site.test/en/guides/page/2',
      'https://site.test/en/guides/topics/road-trips',
      'https://site.test/vi/guides/topics/road-trips',
      'https://site.test/en/guides/topics/road-trips/page/2',
    ]);
    expect(lists[2]?.alternates).toEqual({
      languages: {
        en: 'https://site.test/en/guides/page/2',
        'x-default': 'https://site.test/en/guides/page/2',
      },
    });
  });
});
