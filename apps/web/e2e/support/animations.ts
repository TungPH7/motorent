import type { Page } from '@playwright/test';

/**
 * Waits until every time-based animation that ends has ended (the hero's price card and status
 * rising in, an island's tags fading in), so a check that measures colours or places sees the page
 * at rest. Animations that never end (a floating island, the ring's turning letters) and ones driven
 * by scrolling are left alone: waiting for them would never finish.
 */
export async function finiteAnimationsDone(page: Page): Promise<void> {
  await page.evaluate(async () => {
    await Promise.all(
      document
        .getAnimations()
        .filter(
          (animation) =>
            animation.timeline === document.timeline &&
            animation.effect?.getComputedTiming().endTime !== Infinity,
        )
        // One cancelled meanwhile (its element went) is over too.
        .map((animation) => animation.finished.catch(() => undefined)),
    );
  });
}
