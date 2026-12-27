import type { Page } from '@playwright/test';

declare global {
  interface Window {
    __layoutShift?: number;
  }
}

/** A layout-shift entry (Chromium): its score and the nodes that moved. */
type LayoutShiftEntry = PerformanceEntry & {
  value: number;
  sources: readonly { node: Node | null }[];
};

/**
 * Sums the page's layout shifts from its first frame (stricter than CLS: no shift at all may
 * happen), less the ones that move nothing but the site header's own parts: on every page, its
 * links move a few pixels sideways when the brand font comes in just after the first paint (the shop
 * name), which is not what these tests are about. A header that grows and pushes the page down still
 * counts: the page's nodes move too. Only Chromium reports shifts; elsewhere the sum stays 0. Call it
 * before `goto`.
 */
export async function watchLayoutShift(page: Page): Promise<void> {
  await page.addInitScript(() => {
    window.__layoutShift = 0;
    if (!PerformanceObserver.supportedEntryTypes.includes('layout-shift')) return;
    const inSiteHeader = (node: Node | null) => {
      const element = node instanceof Element ? node : (node?.parentElement ?? null);
      if (element === null) return false;
      return element.closest('header') !== null && element.closest('main') === null;
    };
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as LayoutShiftEntry[]) {
        const headerOnly =
          entry.sources.length > 0 && entry.sources.every((source) => inSiteHeader(source.node));
        if (!headerOnly) window.__layoutShift = (window.__layoutShift ?? 0) + entry.value;
      }
    }).observe({ type: 'layout-shift', buffered: true });
  });
}

/** The shifts summed so far by `watchLayoutShift`. */
export const layoutShift = (page: Page) => page.evaluate(() => window.__layoutShift);
