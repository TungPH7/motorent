// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getBikeModels } from '~/lib/api/site-data';
import { bikeModelFixture } from '~/testing/msw/public-api';
import sitemap from './sitemap';

vi.mock('~/lib/api/site-data', () => ({ getBikeModels: vi.fn() }));

beforeEach(() => {
  vi.mocked(getBikeModels).mockResolvedValue([bikeModelFixture({ slug: 'honda-lead' })]);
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
});
