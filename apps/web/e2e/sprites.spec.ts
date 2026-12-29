import type { Page } from '@playwright/test';
import { expect, test } from './support/csp-test';
import { openStory } from './support/home-page';

/**
 * The drawings kept out of the pages' HTML (the chat apps' marks, the home story's objects,
 * the prices page's petrol pump) are
 * sprites served by routes of the site: a wrong address or a failed route would leave empty boxes
 * that no other test sees.
 */

/** The sprite files the page's <use> elements draw from: their addresses before the `#`. */
async function spriteUrls(page: Page): Promise<string[]> {
  const hrefs = await page
    .locator('use[href]')
    .evaluateAll((uses) => uses.map((use) => use.getAttribute('href') ?? ''));
  // A bare `#id` points into the page itself.
  return [...new Set(hrefs.map((href) => href.split('#')[0] ?? '').filter(Boolean))];
}

const PAGES = [
  { path: '/en/bikes', story: false, sprites: ['/chat-marks.svg'] },
  { path: '/en/prices', story: false, sprites: ['/chat-marks.svg', '/price-pump.svg'] },
  { path: '/en', story: true, sprites: ['/chat-marks.svg', '/story-objects.svg'] },
];

test('every sprite a page draws from answers 200', async ({ page, request }) => {
  for (const { path, story, sprites } of PAGES) {
    await page.goto(path);
    if (story) await openStory(page);
    const urls = await spriteUrls(page);
    // The sprites this page is known to use, so the loop below never passes on an empty list.
    expect(urls.map((url) => new URL(url, page.url()).pathname).sort(), path).toEqual(sprites);
    for (const url of urls) {
      const response = await request.get(url);
      expect(response.status(), url).toBe(200);
      expect(response.headers()['content-type'], url).toContain('image/svg+xml');
    }
  }
});
