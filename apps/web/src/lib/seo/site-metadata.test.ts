import { describe, expect, it } from 'vitest';
import { buildSiteMetadata } from './site-metadata';

const BASE = {
  shopName: 'Tiệm Thử',
  siteUrl: 'https://site.test',
  iconUrl: '/logo.svg',
  naverVerification: null,
};

describe('buildSiteMetadata', () => {
  it('titles pages with the shop name from the api', () => {
    expect(buildSiteMetadata({ ...BASE, indexing: true }).title).toEqual({
      default: 'Tiệm Thử',
      template: '%s · Tiệm Thử',
    });
  });

  it('keeps search engines out until SITE_INDEXING is true', () => {
    expect(buildSiteMetadata({ ...BASE, indexing: false }).robots).toEqual({
      index: false,
      follow: false,
    });
    expect(buildSiteMetadata({ ...BASE, indexing: true }).robots).toBeUndefined();
  });
});
