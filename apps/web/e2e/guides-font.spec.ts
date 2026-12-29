import type { Page } from '@playwright/test';
import { expect, test } from './support/csp-test';
import { layoutShift, watchLayoutShift } from './support/layout-shift';
import { SEED_GUIDE } from './support/seed';

/**
 * The newspaper's stand-in faces (paper-tokens.module.css): on a slow line the brand face comes in
 * after the first paint, and no headline may take another line then. Only Chromium reports shifts.
 */
test.skip(({ browserName }) => browserName !== 'chromium', 'Only Chromium reports layout shifts.');

const PATHS = [
  '/en/guides',
  '/en/guides/topics/road-trips',
  `/en/guides/${SEED_GUIDE.en.slug}`,
  '/en/faq',
];
const VIEWPORTS = [
  { width: 390, height: 844 },
  { width: 1440, height: 900 },
];
/** The most a page may move (spec §4.1). */
const MOST_SHIFT = 0.001;

/** Every headline of the page with its height. */
const headlines = (page: Page) =>
  page
    .getByRole('main')
    .getByRole('heading')
    .evaluateAll((all) =>
      all.map((one) => [one.textContent, Math.round(one.getBoundingClientRect().height)]),
    );

for (const viewport of VIEWPORTS) {
  for (const path of PATHS) {
    test(`${path} keeps its lines when the brand face comes late, ${viewport.width} px wide`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      let release = () => {};
      const held = new Promise<void>((resolve) => {
        release = resolve;
      });
      await page.route(/\.woff2/, async (route) => {
        await held;
        await route.continue();
      });
      await watchLayoutShift(page);
      await page.goto(path, { waitUntil: 'domcontentloaded' });
      const title = page.getByRole('heading', { level: 1 });
      await expect(title).toBeVisible();
      const before = await headlines(page);
      expect(before.length).toBeGreaterThan(1);

      release();
      // The stack names the brand face as the font loader does: with another name, the device's
      // heavy face would stay for good.
      const family = await title.evaluate((heading) => getComputedStyle(heading).fontFamily);
      expect(family).toContain('brandLatin');
      await expect
        .poll(() =>
          page.evaluate(() =>
            [...document.fonts].some(
              ({ family: name, status }) =>
                name.replaceAll(/["']/g, '') === 'brandLatin' && status === 'loaded',
            ),
          ),
        )
        .toBe(true);
      await page.evaluate(() => document.fonts.ready);
      expect(await headlines(page)).toEqual(before);
      expect(await layoutShift(page)).toBeLessThanOrEqual(MOST_SHIFT);
    });
  }
}
