import type { Page } from '@playwright/test';

/** Lets the page paint twice, so its scroll listeners and IntersectionObservers have both run. */
export const twoFrames = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
      }),
  );

/**
 * Waits until every time-based animation that ends has ended (the hero's price card and status
 * rising in, an island's tags fading in), so a check that measures colours or places sees the page
 * at rest. Animations that never end (a floating island, the ring's turning letters) and ones driven
 * by scrolling are left alone: waiting for them would never finish. So are those of a home frame
 * off screen (`content-visibility: auto`): the browser holds them until the frame shows.
 */
export async function finiteAnimationsDone(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const rendered = ({ effect }: Animation) =>
      !(effect instanceof KeyframeEffect) ||
      effect.target === null ||
      effect.target.checkVisibility({ contentVisibilityAuto: true });
    await Promise.all(
      document
        .getAnimations()
        .filter(
          (animation) =>
            animation.timeline === document.timeline &&
            animation.effect?.getComputedTiming().endTime !== Infinity &&
            rendered(animation),
        )
        // One cancelled meanwhile (its element went) is over too.
        .map((animation) => animation.finished.catch(() => undefined)),
    );
  });
}
