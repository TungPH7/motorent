import type { Page } from '@playwright/test';
import { expect, test } from './support/csp-test';
import { islands, livingCanvases, scrollToIsland, shownIsland } from './support/home-page';
import { loaded } from './support/images';
import { layoutShift, watchLayoutShift } from './support/layout-shift';
import {
  LIVING_TIMEOUT_MS,
  maskImage,
  moveMouse,
  skipWithoutWebgl,
  STILL_WAIT_MS,
} from './support/living-photo';
import { watchErrors } from './support/page-errors';
import { SEED_MODELS } from './support/seed';

/**
 * The home page's island section (spec §5.4 rows 2–3, §5.7.1, §5.8) with the seed: the Evo first,
 * cut out by its depth map on its island picture at the Dragon Bridge; Lead next, with no depth map,
 * island picture or landmark. Tests that check content only run with reduced motion: an island
 * floats for ever otherwise, and Playwright waits for an element to stand still before it scrolls
 * to it or clicks it. Tests of the living photo need the motion: they never wait for island content
 * to stand still (no Playwright scrolling, clicking or hovering on it).
 */
const { evo, lead } = SEED_MODELS;

/** The living photo's frame on the island on show: the still image and, once alive, the canvas. */
const frame = (page: Page) => shownIsland(page).locator('[data-cutout]');
/** The bike on the island on show, by its name. */
const bike = (page: Page, name: string) =>
  shownIsland(page).getByRole('img', { name, exact: true });
/** "Move over the bike to look around", under the stage. */
const hint = (page: Page) => islands(page).locator('[data-hint]');
/** The canvas of a living photo on the island on show. */
const livingCanvas = (page: Page) => shownIsland(page).locator('[data-living="on"] canvas');

test("the first island's bike comes alive on the first move, the page's one canvas, with no error and no layout shift", async ({
  page,
  browserName,
}) => {
  const errors = watchErrors(page);
  await watchLayoutShift(page);

  await page.goto('/en');
  await skipWithoutWebgl(page, browserName);
  // The electric model, the seed's Evo, is on show first: on its island picture, cut out.
  await expect(bike(page, evo.name)).toBeAttached();
  await expect(shownIsland(page)).toHaveAttribute('data-island', 'image');
  await expect(frame(page)).toHaveAttribute('data-cutout', 'on');
  await scrollToIsland(page);
  // A still bike does not follow the mouse: nothing says it does, though the hint has its room.
  await expect(hint(page)).toBeHidden();
  expect((await hint(page).boundingBox())?.height).toBeGreaterThan(0);
  await moveMouse(page);

  await expect(livingCanvas(page)).toBeVisible({ timeout: LIVING_TIMEOUT_MS });
  await expect(hint(page)).toBeVisible();
  // The canvas took over: the still image hides, and stays in the layout.
  await expect(bike(page, evo.name)).toHaveCSS('opacity', '0');
  // Spec §5.7.1: one WebGL canvas on the page; the hero has none.
  await expect(livingCanvases(page)).toHaveCount(1);
  expect(await layoutShift(page)).toBe(0);
  expect(errors).toEqual([]);
});

test('the canvas goes with the island on show: never two, none for a card', async ({
  page,
  browserName,
}) => {
  await page.goto('/en');
  await skipWithoutWebgl(page, browserName);
  await scrollToIsland(page);
  await moveMouse(page);
  await expect(livingCanvas(page)).toBeVisible({ timeout: LIVING_TIMEOUT_MS });

  // Previous and next stand still under the stage: Playwright may click them while islands float.
  const section = islands(page);
  await section.getByRole('button', { name: 'Next bike' }).click();
  // Lead has no depth map, so no canvas; the Evo's falling island lets go of its own.
  await expect(bike(page, lead.name)).toBeAttached();
  await expect(livingCanvases(page)).toHaveCount(0);
  await expect(hint(page)).toBeHidden();

  await section.getByRole('button', { name: 'Previous bike' }).click();
  await expect(bike(page, evo.name)).toBeAttached();
  await expect(livingCanvas(page)).toBeVisible({ timeout: LIVING_TIMEOUT_MS });
  await expect(livingCanvases(page)).toHaveCount(1);
});

test('next brings Lead, which has no depth map, as a card on the sky; the tags and counter follow', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/en');
  await scrollToIsland(page);
  const section = islands(page);
  await expect(section.locator('[data-landmark]')).toHaveText('Dragon Bridge · Han River');
  // Free today: nothing to say (the design shows no tag).
  await expect(section.locator('[data-tone]')).toHaveCount(0);
  await expect(section.locator('[data-counter]')).toHaveText(/^01 \/ 0\d$/);
  // The Evo's island picture, a transparent PNG, comes through the site's image route under its CSP.
  const picture = shownIsland(page).locator('img[alt=""]');
  await expect.poll(() => picture.evaluate(loaded)).toBe(true);
  // The client has taken over (it marks the cut-out ready): the click is not lost to hydration.
  await expect(frame(page)).toHaveAttribute('data-mask', 'ready');

  await section.getByRole('button', { name: 'Next bike' }).click();
  await expect(bike(page, lead.name)).toBeVisible();
  // Spec §5.8: a bike without a depth map is a white-bordered card; an island without a picture
  // is the CSS sky with its clouds; no landmark, no landmark tag.
  await expect(frame(page)).toHaveAttribute('data-cutout', 'card');
  await expect(shownIsland(page)).toHaveAttribute('data-island', 'sky');
  await expect(section.locator('[data-landmark]')).toHaveCount(0);
  await expect(section.locator('[data-tone]')).toHaveText('In maintenance');
  await expect(section.locator('[data-counter]')).toHaveText(/^02 \/ 0\d$/);
});

test("with reduced motion the island's bike stays a still image, cut out by its depth map", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/en');
  await scrollToIsland(page);
  await moveMouse(page);
  // Not vacuous: the photo has its depth map, and the mask that cuts the bike out is on.
  await expect(frame(page)).toHaveAttribute('data-depth', '');
  await expect(frame(page)).toHaveAttribute('data-cutout', 'on');
  await expect(frame(page)).toHaveAttribute('data-mask', 'ready');
  const mask = await maskImage(bike(page, evo.name));
  expect(mask).toContain('.depth-');
  expect(mask).toContain('.png');
  // Nothing to wait for: the check is that nothing has happened after the living photo would have.
  await page.waitForTimeout(STILL_WAIT_MS);
  await expect(livingCanvases(page)).toHaveCount(0);
  await expect(bike(page, evo.name)).toBeVisible();
  await expect(bike(page, evo.name)).toHaveCSS('opacity', '1');
});

test.describe('on a device set to dark', () => {
  test.use({ colorScheme: 'dark' });

  test("the island's bike is cut out of its background by the depth map", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/en');
    await scrollToIsland(page);
    await expect(frame(page)).toHaveAttribute('data-cutout', 'on');
    // The mask applies only once the map is loaded and decoded.
    await expect(frame(page)).toHaveAttribute('data-mask', 'ready');
    const mask = await maskImage(bike(page, evo.name));
    expect(mask).toContain('.depth-');
    expect(mask).toContain('.png');
  });
});

test.describe('without script', () => {
  test.use({ javaScriptEnabled: false });

  test('every bike of the list shows, as its plain photo', async ({ page }) => {
    await page.goto('/en');
    const thumbs = islands(page).locator('[data-thumb="island"]');
    // The Evo has an island picture and a depth map: with script it would stand on its island.
    await expect(thumbs).not.toHaveCount(0);
    for (const thumb of await thumbs.all()) {
      const [picture, photo] = [thumb.locator('img').first(), thumb.locator('img').last()];
      await expect(picture).toBeHidden();
      await expect(photo).toBeVisible();
      await expect(photo).toHaveCSS('opacity', '1');
      // The whole box is its frame, not the small place a bike has on an island.
      expect(await photo.boundingBox()).toEqual(await thumb.boundingBox());
    }
  });
});
