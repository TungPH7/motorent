import type { Page } from '@playwright/test';

/** A 1×1 transparent PNG: what a map tile is in the tests. */
const TILE_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
const TILE_PNG = Buffer.from(TILE_PNG_BASE64, 'base64');

export const TILE_HOST_PATTERN = 'https://tile.openstreetmap.org/**';
export const YOUTUBE_PATTERNS = [
  'https://www.youtube-nocookie.com/**',
  'https://www.youtube.com/**',
];

/**
 * Keeps a page off the real OpenStreetMap and YouTube, so the run never depends on them: a tile is
 * a blank 1×1 PNG, the player a blank page. Returns the tile addresses asked for so far.
 */
export interface OutsideTraffic {
  tileRequests: string[];
}

export async function blockOutsideTraffic(page: Page): Promise<OutsideTraffic> {
  const tileRequests: string[] = [];
  await page.route(TILE_HOST_PATTERN, async (route) => {
    tileRequests.push(route.request().url());
    await route.fulfill({ status: 200, contentType: 'image/png', body: TILE_PNG });
  });
  for (const pattern of YOUTUBE_PATTERNS) {
    await page.route(pattern, (route) =>
      route.fulfill({ status: 200, contentType: 'text/html', body: '<html></html>' }),
    );
  }
  return { tileRequests };
}
