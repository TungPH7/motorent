import type { Page } from '@playwright/test';

/** The home page's island section ("Two bikes, two corners of Da Nang."). */
export const islands = (page: Page) => page.getByRole('region', { name: /corners? of Da Nang\.$/ });

/** The island on show (the others are falling away or put away). */
export const shownIsland = (page: Page) => islands(page).locator('[data-island][data-current]');

/** The page's living photos at work: every canvas but the delivery map's, which has no WebGL. */
export const livingCanvases = (page: Page) => page.locator('canvas:not(figure canvas)');

/**
 * Brings the island on show to the middle of the screen, where its lazy pictures load. Not with
 * Playwright's own scrolling: that waits for the element to stand still, and an island floats for
 * ever unless the page runs with reduced motion.
 */
export async function scrollToIsland(page: Page) {
  await shownIsland(page).evaluate((island) => island.scrollIntoView({ block: 'center' }));
}

/**
 * Opens the home story (plan 5c): it mounts only once its sentinel, after the islands, nears the
 * viewport. Scrolls the sentinel into view and waits for the story's root. Every e2e test of a
 * frame calls this first.
 */
export async function openStory(page: Page) {
  // To the bottom of the screen, as a reader scrolling down meets it: what follows the story stays
  // below the screen while the story comes in.
  await page.locator('[data-story-gate]').evaluate((gate) => gate.scrollIntoView({ block: 'end' }));
  await page.locator('[data-story]').waitFor({ state: 'attached' });
}
