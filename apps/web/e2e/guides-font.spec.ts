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

/** Where the content of each page starts: what stands above it is the first thing a guest reads. */
const CONTENT = [
  { path: '/en/guides', below: 'main article > div' },
  { path: '/en/guides/topics/road-trips', below: 'main article' },
  { path: `/en/guides/${SEED_GUIDE.en.slug}`, below: 'main article > :nth-child(2)' },
  { path: '/en/faq', below: 'main section' },
];
const PHONE_WIDTHS = Array.from({ length: 41 }, (_, step) => 360 + 2 * step);

for (const { path, below } of CONTENT) {
  // Each text has its own few widths where one face needs a line more than the other: a check at
  // one or two widths sees none of them.
  test(`the words over ${path} take the same room in both faces on every phone`, async ({
    page,
  }) => {
    let release = () => {};
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route(/\.woff2/, async (route) => {
      await held;
      await route.continue();
    });
    await page.goto(path, { waitUntil: 'domcontentloaded' });
    const content = page.locator(below).first();
    await expect(content).toBeAttached();
    const starts = async () => {
      const tops: Record<number, number> = {};
      for (const width of PHONE_WIDTHS) {
        await page.setViewportSize({ width, height: 844 });
        tops[width] = await content.evaluate((node) =>
          Math.round(node.getBoundingClientRect().top + window.scrollY),
        );
      }
      return tops;
    };
    const before = await starts();
    release();
    await expect
      .poll(() =>
        page.evaluate(() =>
          [...document.fonts].some(
            ({ family, status }) => family.includes('brandLatin') && status === 'loaded',
          ),
        ),
      )
      .toBe(true);
    await page.evaluate(() => document.fonts.ready);
    expect(await starts()).toEqual(before);
  });
}
