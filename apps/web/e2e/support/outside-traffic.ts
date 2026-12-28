import type { Page } from '@playwright/test';

/** The embedded map's address (config/map), never the links that open Google Maps. */
export const MAP_EMBED_PATTERN = /^https:\/\/www\.google\.com\/maps\?/;
/** What stands in for the map: a page with a language and a title, as the accessibility check reads frames too. */
const MAP_PAGE = '<!doctype html><html lang="en"><title>Map</title></html>';
export const YOUTUBE_PATTERNS = [
  'https://www.youtube-nocookie.com/**',
  'https://www.youtube.com/**',
];

/**
 * Keeps a page off the real Google Maps and YouTube, so the run never depends on them: the map and
 * the player are blank pages. Returns the map addresses asked for so far.
 */
export interface OutsideTraffic {
  mapRequests: string[];
}

export async function blockOutsideTraffic(page: Page): Promise<OutsideTraffic> {
  const mapRequests: string[] = [];
  await page.route(MAP_EMBED_PATTERN, async (route) => {
    mapRequests.push(route.request().url());
    await route.fulfill({ status: 200, contentType: 'text/html', body: MAP_PAGE });
  });
  for (const pattern of YOUTUBE_PATTERNS) {
    await page.route(pattern, (route) =>
      route.fulfill({ status: 200, contentType: 'text/html', body: '<html></html>' }),
    );
  }
  return { mapRequests };
}
