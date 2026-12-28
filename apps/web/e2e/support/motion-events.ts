import type { Page } from '@playwright/test';
import { MOTION_EVENTS } from '../../src/components/quiet-motion-events/quiet-motion-events-script';

declare global {
  interface Window {
    __motionEvents?: { atWindow: number; atDocument: string[] };
  }
}

/**
 * Counts the animation and transition events the page fires (at the window, which sees them all)
 * and lists those that get past it, to where React listens. Call it before `goto`.
 */
export async function watchMotionEvents(page: Page): Promise<void> {
  await page.addInitScript((types) => {
    const seen = { atWindow: 0, atDocument: [] as string[] };
    window.__motionEvents = seen;
    for (const type of types) {
      window.addEventListener(type, () => (seen.atWindow += 1), true);
      document.addEventListener(type, () => seen.atDocument.push(type), true);
    }
  }, MOTION_EVENTS);
}

/** The events seen so far by `watchMotionEvents`. */
export const motionEvents = (page: Page) =>
  page.evaluate(() => window.__motionEvents ?? { atWindow: 0, atDocument: [] });
