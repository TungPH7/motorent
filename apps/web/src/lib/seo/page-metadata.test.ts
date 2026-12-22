import { describe, expect, it } from 'vitest';
import { pageMetadata } from './page-metadata';

const PAGE = {
  siteUrl: 'https://site.test',
  siteName: 'Tiệm Thử',
  title: 'Our bikes',
  description: 'Scooters and electric bikes, with today’s status.',
};

describe('pageMetadata', () => {
  it('points the canonical at the page itself, absolute', () => {
    expect(pageMetadata({ ...PAGE, locale: 'ko', path: '/bikes' }).alternates?.canonical).toBe(
      'https://site.test/ko/bikes',
    );
    expect(pageMetadata({ ...PAGE, locale: 'en', path: '/' }).alternates?.canonical).toBe(
      'https://site.test/en',
    );
  });

  it('lists the six languages and x-default, with zh-Hans', () => {
    expect(pageMetadata({ ...PAGE, locale: 'fr', path: '/prices' }).alternates?.languages).toEqual({
      en: 'https://site.test/en/prices',
      ko: 'https://site.test/ko/prices',
      fr: 'https://site.test/fr/prices',
      'zh-Hans': 'https://site.test/zh/prices',
      ja: 'https://site.test/ja/prices',
      vi: 'https://site.test/vi/prices',
      'x-default': 'https://site.test/en/prices',
    });
  });

  it('describes the page for Open Graph and Twitter in its language', () => {
    const metadata = pageMetadata({ ...PAGE, locale: 'zh', path: '/bikes' });
    expect(metadata.title).toBe('Our bikes');
    expect(metadata.description).toBe(PAGE.description);
    expect(metadata.openGraph).toEqual({
      type: 'website',
      url: 'https://site.test/zh/bikes',
      title: 'Our bikes',
      description: PAGE.description,
      siteName: 'Tiệm Thử',
      locale: 'zh_CN',
      alternateLocale: ['en_US', 'ko_KR', 'fr_FR', 'ja_JP', 'vi_VN'],
      images: [
        {
          url: 'https://site.test/zh/opengraph-image',
          width: 1200,
          height: 630,
          type: 'image/png',
        },
      ],
    });
    expect(metadata.twitter).toEqual({ card: 'summary_large_image' });
  });

  it("uses a model's own social image when the page has one", () => {
    const metadata = pageMetadata({
      ...PAGE,
      locale: 'ja',
      path: '/bikes/honda-lead',
      imagePath: '/bikes/honda-lead',
    });
    expect(metadata.openGraph?.images).toEqual([
      expect.objectContaining({ url: 'https://site.test/ja/bikes/honda-lead/opengraph-image' }),
    ]);
  });

  it("names the shop in the home page's title, which the layout's template does not reach", () => {
    const metadata = pageMetadata({ ...PAGE, locale: 'en', path: '/', title: 'Motorbike rental' });
    expect(metadata.title).toEqual({ absolute: 'Motorbike rental · Tiệm Thử' });
    expect(metadata.openGraph?.title).toBe('Motorbike rental');
  });

  it('lists only the languages a page is published in, in hreflang and Open Graph', () => {
    const metadata = pageMetadata({
      ...PAGE,
      locale: 'vi',
      path: '/guides/xe-may',
      languagePaths: { en: '/guides/scooters', vi: '/guides/xe-may' },
    });
    expect(metadata.alternates?.canonical).toBe('https://site.test/vi/guides/xe-may');
    expect(metadata.alternates?.languages).toEqual({
      en: 'https://site.test/en/guides/scooters',
      vi: 'https://site.test/vi/guides/xe-may',
      'x-default': 'https://site.test/en/guides/scooters',
    });
    expect(metadata.openGraph).toMatchObject({ locale: 'vi_VN', alternateLocale: ['en_US'] });
  });
});
