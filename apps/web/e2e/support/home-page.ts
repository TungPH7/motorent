import type { Page } from '@playwright/test';

/** The home page's island section ("Two bikes, two corners of Da Nang."). */
export const islands = (page: Page) => page.getByRole('region', { name: /corners? of Da Nang\.$/ });

/** The island on show (the others are falling away or put away). */
export const shownIsland = (page: Page) => islands(page).locator('[data-island][data-current]');

/**
 * Brings the island on show to the middle of the screen, where its lazy pictures load. Not with
 * Playwright's own scrolling: that waits for the element to stand still, and an island floats for
 * ever unless the page runs with reduced motion.
 */
export async function scrollToIsland(page: Page) {
  await shownIsland(page).evaluate((island) => island.scrollIntoView({ block: 'center' }));
}
