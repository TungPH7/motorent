import type { Page } from '@playwright/test';

declare global {
  interface Window {
    __realFrame?: typeof requestAnimationFrame;
  }
}

/**
 * Keeps the browser's own requestAnimationFrame for `twoRealFrames`: with `page.clock` the page's
 * frames come only as the test moves the clock. Call it before `page.clock.install`, whose own
 * script belongs to the context too: the context runs its scripts in order, before any of the page.
 */
export async function keepRealFrames(page: Page): Promise<void> {
  await page.context().addInitScript(() => {
    window.__realFrame = window.requestAnimationFrame.bind(window);
  });
}

/** Waits until the browser has drawn, whatever the page's clock says. */
export const twoRealFrames = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const frame = window.__realFrame;
        if (frame === undefined) reject(new Error('Call keepRealFrames before goto.'));
        else frame(() => frame(() => resolve()));
      }),
  );
