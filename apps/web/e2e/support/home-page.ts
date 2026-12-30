import { expect, type Locator, type Page } from '@playwright/test';
import en from '../../messages/en.json' with { type: 'json' };
import { twoFrames } from './animations';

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

/** The titles of the home story's frames 4 to 9 in English, in the order the reader meets them. */
export const STORY_TITLES = {
  steps: en.story.steps.title,
  guides: en.story.guides.title,
  prices: en.story.prices.title,
  licence: en.story.licence.title,
  rating: en.story.rating.title,
  faq: en.story.faq.title,
} as const;

/** A frame of the English home story, by its title. */
export const storyFrame = (page: Page, frame: keyof typeof STORY_TITLES) =>
  page.getByRole('region', { name: STORY_TITLES[frame], exact: true });

/** The home story's progress road, fixed to the bottom edge. */
export const storyRoad = (page: Page) => page.locator('[data-story] > [aria-hidden="true"]');

/**
 * Brings something of the story to the middle of the screen. Not with Playwright's own scrolling:
 * in WebKit that does nothing inside a `content-visibility` frame.
 */
export const center = (target: Locator) =>
  target.evaluate((element) => element.scrollIntoView({ block: 'center' }));

/** Long enough to see whether the browser kept a scroll. */
const SCROLL_KEPT_MS = 100;

/**
 * Opens the home story (plan 5c): it mounts only once its sentinel, after the islands, nears the
 * viewport. Scrolls the sentinel into view and waits for the story's root. Every e2e test of a
 * frame calls this first. Once on CI, WebKit stayed at the top after a scroll made before it had
 * drawn the new page, which no reader can do: the scroll is made again, but only while the sentinel
 * has not come into view. From there the page has to open the story by itself.
 */
export async function openStory(page: Page) {
  const gate = page.locator('[data-story-gate]');
  await expect(async () => {
    // To the bottom of the screen, as a reader scrolling down meets it: what follows the story stays
    // below the screen while the story comes in.
    await gate.evaluate((sentinel) => sentinel.scrollIntoView({ block: 'end' }));
    await page.waitForTimeout(SCROLL_KEPT_MS);
    const below = await gate.evaluate(
      (sentinel) => sentinel.getBoundingClientRect().top - window.innerHeight,
    );
    expect(below, 'the sentinel is on the screen').toBeLessThanOrEqual(1);
  }).toPass();
  await page.locator('[data-story]').waitFor({ state: 'attached' });
}

/**
 * Opens the story and reads the page on down to its foot, half a screen at a time, so every frame
 * comes on screen and plays its reveals. `atEachStop` runs wherever the reader stops.
 */
export async function readToFoot(
  page: Page,
  atEachStop: () => Promise<void> = () => Promise.resolve(),
) {
  await openStory(page);
  for (let atFoot = false; !atFoot;) {
    await page.evaluate(() => window.scrollBy(0, window.innerHeight / 2));
    await twoFrames(page);
    await atEachStop();
    // A frame may have grown to its real height since: the foot is where the page ends now.
    atFoot = await page.evaluate(
      () => window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1,
    );
  }
}
