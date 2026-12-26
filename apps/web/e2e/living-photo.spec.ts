import type { Locator, Page } from '@playwright/test';
import { expect, test } from './support/csp-test';
import { SEED_MODELS } from './support/seed';

declare global {
  interface Window {
    __layoutShift?: number;
  }
}

const { evo } = SEED_MODELS;
/** How long after the guest's first move the hero may take to come alive. */
const LIVING_TIMEOUT_MS = 10_000;
/** Longer than the idle wait after load (3 s) plus the time to mount. */
const STILL_WAIT_MS = 6_000;
/** A colour channel may differ this much (of 255) before its pixel counts as different. */
const CHANNEL_TOLERANCE = 16;
/** Review Focus 5: the share of pixels that may differ when the canvas replaces the still image. */
const MAX_DIFFERENT_SHARE = 0.02;

const heroImage = (page: Page) => page.getByRole('img', { name: evo.name, exact: true });
/** The hero's photo frame: the image and, once alive, the canvas over it. */
const heroFrame = (page: Page) => heroImage(page).locator('xpath=..');

const loaded = (image: Locator) =>
  expect
    .poll(() => image.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0))
    .toBe(true);

/** The first interaction, which starts the living photo (away from the photo: no tilt). */
async function moveMouse(page: Page) {
  await page.mouse.move(1, 1);
  await page.mouse.move(5, 5);
}

/** A browser without WebGL keeps the still image; Chromium must have it, so it never skips. */
async function skipWithoutWebgl(page: Page, browserName: string) {
  const webgl = await page.evaluate(
    () => document.createElement('canvas').getContext('webgl') !== null,
  );
  test.skip(!webgl && browserName !== 'chromium', 'This browser has no WebGL here.');
}

/** The share of pixels in which two screenshots of the same size differ, compared in a page. */
async function differentShare(page: Page, before: Buffer, after: Buffer): Promise<number> {
  const blank = await page.context().newPage();
  try {
    return await blank.evaluate(
      async ({ shots, tolerance }) => {
        const [first, second] = await Promise.all(
          shots.map(async (base64) => {
            const image = new Image();
            image.src = `data:image/png;base64,${base64}`;
            await image.decode();
            const canvas = document.createElement('canvas');
            canvas.width = image.width;
            canvas.height = image.height;
            const context = canvas.getContext('2d');
            if (!context) throw new Error('No 2d canvas.');
            context.drawImage(image, 0, 0);
            return context.getImageData(0, 0, image.width, image.height);
          }),
        );
        if (!first || !second || first.width !== second.width || first.height !== second.height) {
          return 1;
        }
        let different = 0;
        for (let at = 0; at < first.data.length; at += 4) {
          const delta = Math.max(
            ...[0, 1, 2].map((c) =>
              Math.abs((first.data[at + c] ?? 0) - (second.data[at + c] ?? 0)),
            ),
          );
          if (delta > tolerance) different += 1;
        }
        return different / (first.width * first.height);
      },
      {
        shots: [before.toString('base64'), after.toString('base64')],
        tolerance: CHANNEL_TOLERANCE,
      },
    );
  } finally {
    await blank.close();
  }
}

test('the hero comes alive on the first move, with no error and no layout shift', async ({
  page,
  browserName,
}) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  // Only Chromium reports layout shifts; elsewhere the sum stays 0.
  await page.addInitScript(() => {
    window.__layoutShift = 0;
    if (!PerformanceObserver.supportedEntryTypes.includes('layout-shift')) return;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as (PerformanceEntry & { value: number })[]) {
        window.__layoutShift = (window.__layoutShift ?? 0) + entry.value;
      }
    }).observe({ type: 'layout-shift', buffered: true });
  });

  await page.goto('/en');
  await skipWithoutWebgl(page, browserName);
  await moveMouse(page);

  await expect(page.locator('[data-living="on"] canvas')).toBeVisible({
    timeout: LIVING_TIMEOUT_MS,
  });
  // The canvas took over: the still image hides, and stays in the layout.
  await expect(heroFrame(page)).toHaveAttribute('data-living', 'on');
  await expect(heroImage(page)).toHaveCSS('opacity', '0');
  await expect(heroImage(page)).toBeAttached();
  expect(await page.evaluate(() => window.__layoutShift)).toBe(0);
  expect(errors).toEqual([]);
});

test('with reduced motion the hero stays a still image', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/en');
  await moveMouse(page);
  // Not vacuous: the photo has its depth map.
  await expect(heroFrame(page)).toHaveAttribute('data-depth', '');
  // Nothing to wait for: the check is that nothing has happened after the living photo would have.
  await page.waitForTimeout(STILL_WAIT_MS);
  await expect(page.locator('canvas')).toHaveCount(0);
  await expect(heroImage(page)).toBeVisible();
  await expect(heroImage(page)).toHaveCSS('opacity', '1');
});

test("a model's page has one living photo, over its first gallery photo", async ({
  page,
  browserName,
}) => {
  await page.goto(`/en/bikes/${evo.slug}`);
  await skipWithoutWebgl(page, browserName);
  await moveMouse(page);

  const first = page.getByRole('list', { name: 'Photos' }).getByRole('listitem').first();
  await expect(first.locator('[data-living="on"] > canvas')).toBeVisible({
    timeout: LIVING_TIMEOUT_MS,
  });
  await expect(page.locator('canvas')).toHaveCount(1);
});

test.describe('on a device set to dark', () => {
  test.use({ colorScheme: 'dark' });

  test("the hero's bike is cut out of its background by the depth map", async ({ page }) => {
    await page.goto('/en');
    // The mask applies only once the map is loaded and decoded.
    await expect(heroFrame(page)).toHaveAttribute('data-mask', 'ready');
    const mask = await heroImage(page).evaluate((img) => getComputedStyle(img).maskImage);
    expect(mask).toContain('.depth-');
    expect(mask).toContain('.png');
  });
});

test('the canvas takes over from the still image without a visible jump', async ({
  page,
  browserName,
}) => {
  // Every animation frame gets the same time, so the canvas stays at its first frame: the one that
  // replaces the still image. The effects fade in only after it (in light mode the photo's own
  // background goes too), so a later frame differs on purpose.
  await page.addInitScript(() => {
    const request = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (callback) => request(() => callback(0));
  });
  // The canvas needs the depth map: held back, the living photo cannot start before the first shot,
  // however long that takes (the idle wait after load, or the screenshot scrolling to the frame).
  let releaseDepthMap: () => void = () => undefined;
  const released = new Promise<void>((resolve) => {
    releaseDepthMap = resolve;
  });
  await page.route('**/*.depth-*.png', async (route) => {
    await released;
    await route.continue();
  });
  await page.goto('/en');
  await skipWithoutWebgl(page, browserName);
  await loaded(heroImage(page));
  const frame = heroFrame(page);
  const before = await frame.screenshot();
  // The shot is of the still image: the canvas had not taken over yet.
  await expect(frame).not.toHaveAttribute('data-living', 'on');
  releaseDepthMap();

  await moveMouse(page);
  await expect(frame).toHaveAttribute('data-living', 'on', { timeout: LIVING_TIMEOUT_MS });
  const after = await frame.screenshot();

  expect(await differentShare(page, before, after)).toBeLessThan(MAX_DIFFERENT_SHARE);
});
