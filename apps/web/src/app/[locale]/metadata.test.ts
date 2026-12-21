import { HttpResponse, http } from 'msw';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type * as SiteData from '~/lib/api/site-data';
import { getBikeModels, getSite } from '~/lib/api/site-data';
import { server } from '~/testing/msw/server';
import {
  apiUrl,
  articleEntryFixture,
  articleFixture,
  bikeModelFixture,
  siteFixture,
} from '~/testing/msw/public-api';
import { generateMetadata as bikeMetadata } from './bikes/[slug]/page';
import { generateMetadata as bikesMetadata } from './bikes/page';
import { generateMetadata as guideMetadata } from './guides/[slug]/page';
import { generateMetadata as guidesMetadata } from './guides/page';
import { generateMetadata as homeMetadata } from './page';
import { generateMetadata as pricesMetadata } from './prices/page';
import { generateMetadata as privacyMetadata } from './privacy/page';

// Pages that look for a draft ask Next for draft mode, which only exists inside a request: off here.
vi.mock('next/headers', () => ({ draftMode: () => Promise.resolve({ isEnabled: false }) }));
vi.mock('next-intl/server', async () =>
  (await import('~/testing/intl-server-mock')).intlServerMock(),
);
vi.mock('~/lib/api/site-data', async (importOriginal) => ({
  ...(await importOriginal<typeof SiteData>()),
  getSite: vi.fn(),
  getBikeModels: vi.fn(),
}));

const GUIDE_ENTRIES = [
  articleEntryFixture({
    slug: 'riding',
    title: 'Riding',
    description: 'How to ride.',
    formerSlugs: ['old-riding'],
    alternates: { en: 'riding', vi: 'chay-xe' },
  }),
  articleEntryFixture({
    locale: 'vi',
    slug: 'chay-xe',
    title: 'Chạy xe',
    description: 'Cách chạy xe.',
    alternates: { en: 'riding', vi: 'chay-xe' },
  }),
];

beforeEach(() => {
  server.use(
    http.get(apiUrl('/articles'), () => HttpResponse.json({ data: GUIDE_ENTRIES })),
    http.get(apiUrl('/articles/art1/en'), () =>
      HttpResponse.json(articleFixture({ ...GUIDE_ENTRIES[0] })),
    ),
  );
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

  it('guide list: hreflang only in the languages that have a guide', async () => {
    const metadata = await guidesMetadata(params({ locale: 'en' }));
    expect(metadata.title).toBe('Travel guides');
    expect(metadata.alternates?.canonical).toBe('https://site.test/en/guides');
    expect(metadata.alternates?.languages).toEqual({
      en: 'https://site.test/en/guides',
      vi: 'https://site.test/vi/guides',
      'x-default': 'https://site.test/en/guides',
    });
  });

  it("guide: the article's title and description, with its own slug in each language", async () => {
    const metadata = await guideMetadata(params({ locale: 'en', slug: 'riding' }));
    expect(metadata.title).toBe('Riding');
    expect(metadata.description).toBe('How to ride.');
    expect(metadata.alternates?.canonical).toBe('https://site.test/en/guides/riding');
    expect(metadata.alternates?.languages).toEqual({
      en: 'https://site.test/en/guides/riding',
      vi: 'https://site.test/vi/guides/chay-xe',
      'x-default': 'https://site.test/en/guides/riding',
    });
    expect(metadata.openGraph).toMatchObject({ alternateLocale: ['vi_VN'] });
  });

  it('guide: nothing for a slug that is not on the web, or has moved', async () => {
    expect(await guideMetadata(params({ locale: 'en', slug: 'no-such' }))).toEqual({});
    expect(await guideMetadata(params({ locale: 'en', slug: 'old-riding' }))).toEqual({});
    expect(await guideMetadata(params({ locale: 'ko', slug: 'riding' }))).toEqual({});
  });
});
