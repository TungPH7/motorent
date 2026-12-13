// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { indexNowPayload, sitemapUrls } from '../../../scripts/indexnow.mjs';

const SITEMAP = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
<url>
<loc>https://site.test/en</loc>
<xhtml:link rel="alternate" hreflang="ko" href="https://site.test/ko" />
</url>
<url>
<loc>https://site.test/en/bikes?a=1&amp;b=2</loc>
</url>
</urlset>`;

describe('scripts/indexnow.mjs', () => {
  it("reads the sitemap's pages, not its alternates", () => {
    expect(sitemapUrls(SITEMAP)).toEqual([
      'https://site.test/en',
      'https://site.test/en/bikes?a=1&b=2',
    ]);
  });

  it('reports pages of our host only, with the key file at the root', () => {
    expect(
      indexNowPayload({
        siteUrl: 'https://site.test/',
        key: 'a1b2c3d4e5f6a7b8',
        urls: ['https://site.test/en', 'https://elsewhere.test/en'],
      }),
    ).toEqual({
      host: 'site.test',
      key: 'a1b2c3d4e5f6a7b8',
      keyLocation: 'https://site.test/a1b2c3d4e5f6a7b8.txt',
      urlList: ['https://site.test/en'],
    });
  });
});
