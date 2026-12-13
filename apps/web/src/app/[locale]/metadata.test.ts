import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getBikeModels, getSite } from '~/lib/api/site-data';
import { bikeModelFixture, siteFixture } from '~/testing/msw/public-api';
import { generateMetadata as bikeMetadata } from './bikes/[slug]/page';
import { generateMetadata as bikesMetadata } from './bikes/page';
import { generateMetadata as homeMetadata } from './page';
import { generateMetadata as pricesMetadata } from './prices/page';
import { generateMetadata as privacyMetadata } from './privacy/page';

vi.mock('next-intl/server', async () =>
  (await import('~/testing/intl-server-mock')).intlServerMock(),
);
vi.mock('~/lib/api/site-data', () => ({ getSite: vi.fn(), getBikeModels: vi.fn() }));

beforeEach(() => {
  vi.mocked(getSite).mockResolvedValue(siteFixture());
  vi.mocked(getBikeModels).mockResolvedValue([bikeModelFixture()]);
});

const params = <T extends object>(values: T) => ({ params: Promise.resolve(values) });

// Each page gives its own title; the layout's template adds " · <shop>" (lib/seo/site-metadata).
describe('page metadata', () => {
  it('home: the trade and the town, and what the shop does', async () => {
    const metadata = await homeMetadata(params({ locale: 'en' }));
    expect(metadata.title).toEqual({ absolute: 'Motorbike rental in Da Nang · Tiệm Thử' });
    expect(metadata.description).toBe('Scooters and electric bikes, delivered to your hotel.');
    expect(metadata.alternates?.canonical).toBe('https://site.test/en');
  });

  it('bike list: in the language of the page', async () => {
    const metadata = await bikesMetadata(params({ locale: 'ko' }));
    expect(metadata.title).toBe('오토바이');
    expect(metadata.description).toBe('스쿠터와 전기 오토바이, 오늘 이용 가능 여부와 함께.');
    expect(metadata.alternates?.canonical).toBe('https://site.test/ko/bikes');
  });

  it("model: the bike's name and its summary", async () => {
    const metadata = await bikeMetadata(params({ locale: 'en', slug: 'honda-lead' }));
    expect(metadata.title).toBe('Honda Lead');
    expect(metadata.description).toMatch(/^Honda Lead .*125 cc/);
    expect(metadata.alternates?.canonical).toBe('https://site.test/en/bikes/honda-lead');
    expect(metadata.openGraph?.images).toEqual([
      expect.objectContaining({ url: 'https://site.test/en/bikes/honda-lead/opengraph-image' }),
    ]);
    expect(await bikeMetadata(params({ locale: 'en', slug: 'no-such-bike' }))).toEqual({});
  });

  it('prices', async () => {
    const metadata = await pricesMetadata(params({ locale: 'fr' }));
    expect(metadata.title).toBe('Tarifs');
    expect(metadata.description).toMatch(/^Le prix de chaque moto/);
  });

  it('privacy: names the shop in the description', async () => {
    const metadata = await privacyMetadata(params({ locale: 'en' }));
    expect(metadata.title).toBe('Privacy');
    expect(metadata.description).toMatch(/^Tiệm Thử runs this site/);
  });
});
