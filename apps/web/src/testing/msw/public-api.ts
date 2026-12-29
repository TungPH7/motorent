import { DEFAULT_SECOND_APP } from '@motorent/contracts/chat';
import type { PublicArticle, PublicArticleEntry } from '@motorent/contracts/public-articles';
import type { PublicBikeModel, PublicSite } from '@motorent/contracts/public-site';
import { WEEKDAYS } from '@motorent/contracts/settings';

/** The test env's API_URL (vitest.config.mts). */
export const TEST_API = 'http://api.test';
export const apiUrl = (path: string) => `${TEST_API}/api/v1/public${path}`;

/** A shop as the public api answers it: made-up details. */
export function siteFixture(overrides: Partial<PublicSite> = {}): PublicSite {
  return {
    shopName: 'Tiệm Thử Đà Nẵng',
    shortName: 'Tiệm Thử',
    phone: '+84 905 000 111',
    address: '1 Bạch Đằng, Hải Châu, Đà Nẵng',
    email: 'hello@example.com',
    openingHours: WEEKDAYS.map((day) => ({
      day,
      closed: day === 'SUN',
      opensAt: '07:30',
      closesAt: '21:00',
    })),
    mapPoint: null,
    delivery: { freeDistanceMeters: 2_000, feePerKmVnd: 15_000 },
    chatChannels: [],
    secondApps: DEFAULT_SECOND_APP,
    googleRating: null,
    googleReviewUrl: '',
    wechatQrUrl: null,
    homeHero: { wide: null, tall: null },
    rates: null,
    activeTheme: null,
    measurement: null,
    naverVerification: null,
    ...overrides,
  };
}

/** A model photo as the api lists it, without a depth map. */
export function modelPhotoFixture(url: string): PublicBikeModel['photos'][number] {
  return { url, depthUrl: null, width: null, height: null, color: null };
}

export function bikeModelFixture(overrides: Partial<PublicBikeModel> = {}): PublicBikeModel {
  return {
    slug: 'honda-lead',
    name: 'Honda Lead',
    type: 'SCOOTER',
    licenseClass: 'A1',
    engineCc: 125,
    motorWatts: null,
    topSpeedKmh: 90,
    storageLiters: 37,
    seatHeightMm: 760,
    weightKg: 113,
    rangeKm: null,
    dayVnd: 150_000,
    weekVnd: 900_000,
    monthVnd: 2_500_000,
    hourVnd: 30_000,
    depositVnd: 2_000_000,
    island: null,
    islandLandmark: null,
    photos: [],
    availability: { status: 'AVAILABLE_TODAY', availableFrom: null },
    units: [],
    ...overrides,
  };
}

/** One bike of a model, free today; the plate is made up. */
export function bikeUnitFixture(
  overrides: Partial<PublicBikeModel['units'][number]> = {},
): PublicBikeModel['units'][number] {
  return {
    plate: '43T1-000.01',
    color: 'RED',
    modelYear: 2025,
    availability: { status: 'AVAILABLE_TODAY', availableFrom: null },
    ...overrides,
  };
}

/** One published tab of a guide, as the api lists it. */
export function articleEntryFixture(
  overrides: Partial<PublicArticleEntry> = {},
): PublicArticleEntry {
  return {
    id: 'art1',
    kind: 'GUIDE',
    locale: 'en',
    page: null,
    modelSlug: null,
    slug: 'riding-in-da-nang',
    title: 'Riding in Da Nang',
    description: 'What to know before you ride.',
    publishedAt: '2026-12-10T03:00:00.000Z',
    formerSlugs: [],
    alternates: { en: 'riding-in-da-nang' },
    cover: null,
    topic: null,
    authorName: '',
    firstPublishedAt: null,
    readingMinutes: null,
    ...overrides,
  };
}

/** A live article with a one-paragraph body. */
export function articleFixture(overrides: Partial<PublicArticle> = {}): PublicArticle {
  return {
    ...articleEntryFixture(),
    body: {
      type: 'doc',
      content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Hi' }] }],
    },
    photos: {},
    shopValues: {},
    preview: false,
    ...overrides,
  };
}
