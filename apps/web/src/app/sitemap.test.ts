// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getGuideEntries } from '~/lib/api/articles-data';
import { getBikeModels } from '~/lib/api/site-data';
import { articleEntryFixture, bikeModelFixture } from '~/testing/msw/public-api';
import sitemap from './sitemap';

vi.mock('~/lib/api/site-data', () => ({ getBikeModels: vi.fn() }));
vi.mock('~/lib/api/articles-data', () => ({ getGuideEntries: vi.fn() }));

beforeEach(() => {
  vi.mocked(getBikeModels).mockResolvedValue([bikeModelFixture({ slug: 'honda-lead' })]);
  vi.mocked(getGuideEntries).mockResolvedValue([]);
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

  it('still lists the pages when the api has no models', async () => {
    vi.mocked(getBikeModels).mockResolvedValue([]);
    const urls = (await sitemap()).map((entry) => entry.url);
    expect(urls).toHaveLength(4 * 6);
    expect(urls).toContain('https://site.test/vi/bikes');
  });

  it('lists the guides in the languages they are published in, with their own alternates', async () => {
    vi.mocked(getGuideEntries).mockResolvedValue([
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
});
