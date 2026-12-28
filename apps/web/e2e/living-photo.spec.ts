import type { Locator, Page } from '@playwright/test';
import { expect, test } from './support/csp-test';
import { LIVING_TIMEOUT_MS, moveMouse, skipWithoutWebgl } from './support/living-photo';
import { SEED_MODELS } from './support/seed';

/**
 * The living photo of a model's page. The home page's living photo stands on its island, cut out:
 * island-section.spec.ts.
 */
const { evo } = SEED_MODELS;
/** A colour channel may differ this much (of 255) before its pixel counts as different. */
const CHANNEL_TOLERANCE = 16;
/** Review Focus 5: the share of pixels that may differ when the canvas replaces the still image. */
const MAX_DIFFERENT_SHARE = 0.02;

/** The first photo of a model's gallery, the one with the depth map. */
const firstPhoto = (page: Page) =>
  page.getByRole('list', { name: 'Photos' }).getByRole('listitem').first().getByRole('img');
/** Its frame: the image and, once alive, the canvas over it. */
const photoFrame = (page: Page) => firstPhoto(page).locator('xpath=..');

const loaded = (image: Locator) =>
  expect
    .poll(() => image.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0))
    .toBe(true);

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

  test('the bike has one red halo: the still image’s goes when the canvas brings its own', async ({
    page,
    browserName,
  }) => {
    await page.goto(`/en/bikes/${evo.slug}`);
    await skipWithoutWebgl(page, browserName);
    const frame = photoFrame(page);
    const stillHalo = () =>
      frame.evaluate((element) => {
        const { content, opacity } = getComputedStyle(element, '::before');
        // No box at all would also read as "no halo".
        return content === 'none' ? 'missing' : opacity;
      });
    // The mask cuts the bike out, and the page's own halo lies under it.
    await expect(frame).toHaveAttribute('data-mask', 'ready');
    await expect.poll(stillHalo).toBe('1');
    await moveMouse(page);
    await expect(frame).toHaveAttribute('data-living', 'on', { timeout: LIVING_TIMEOUT_MS });
    await expect.poll(stillHalo).toBe('0');
  });
});

/** What a tap asked an iPhone: a stub, since no browser here has the question. */
declare global {
  interface Window {
    tiltQuestions?: number;
  }
}

test("a tap on the living bike asks an iPhone's guest for the tilt, once", async ({
  page,
  browserName,
}) => {
  await page.addInitScript(() => {
    window.tiltQuestions = 0;
    const requestPermission = () => {
      window.tiltQuestions = (window.tiltQuestions ?? 0) + 1;
      return Promise.resolve('denied');
    };
    Object.defineProperty(window, 'DeviceOrientationEvent', { value: { requestPermission } });
  });
  const questions = () => page.evaluate(() => window.tiltQuestions);
  await page.goto(`/en/bikes/${evo.slug}`);
  await skipWithoutWebgl(page, browserName);
  await moveMouse(page);
  const canvas = photoFrame(page).locator('canvas');
  await expect(photoFrame(page)).toHaveAttribute('data-living', 'on', {
    timeout: LIVING_TIMEOUT_MS,
  });
  expect(await questions()).toBe(0);
  await canvas.click();
  expect(await questions()).toBe(1);
  await canvas.click();
  expect(await questions()).toBe(1);
});

test("on a model's page the canvas takes over from the still image without a visible jump", async ({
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
  await page.goto(`/en/bikes/${evo.slug}`);
  await skipWithoutWebgl(page, browserName);
  await loaded(firstPhoto(page));
  const frame = photoFrame(page);
  const before = await frame.screenshot();
  // The shot is of the still image: the canvas had not taken over yet.
  await expect(frame).not.toHaveAttribute('data-living', 'on');
  releaseDepthMap();

  await moveMouse(page);
  await expect(frame).toHaveAttribute('data-living', 'on', { timeout: LIVING_TIMEOUT_MS });
  const after = await frame.screenshot();

  expect(await differentShare(page, before, after)).toBeLessThan(MAX_DIFFERENT_SHARE);
});
