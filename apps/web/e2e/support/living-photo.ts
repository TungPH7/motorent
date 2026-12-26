import type { Locator, Page } from '@playwright/test';
import { test } from './csp-test';

/** How long after the guest's first move a living photo may take to come alive. */
export const LIVING_TIMEOUT_MS = 10_000;
/** Longer than the idle wait after load (3 s) plus the time to mount. */
export const STILL_WAIT_MS = 6_000;

/** The first interaction, which starts the living photo (away from the photo: no tilt). */
export async function moveMouse(page: Page) {
  await page.mouse.move(1, 1);
  await page.mouse.move(5, 5);
}

/** A browser without WebGL keeps the still image; Chromium must have it, so it never skips. */
export async function skipWithoutWebgl(page: Page, browserName: string) {
  const webgl = await page.evaluate(
    () => document.createElement('canvas').getContext('webgl') !== null,
  );
  test.skip(!webgl && browserName !== 'chromium', 'This browser has no WebGL here.');
}

/** The mask the page puts on a still image (its depth map once it cuts the bike out). */
export const maskImage = (image: Locator) =>
  image.evaluate((img) => getComputedStyle(img).maskImage);
