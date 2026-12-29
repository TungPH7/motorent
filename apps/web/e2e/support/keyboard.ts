import type { Locator, Page } from '@playwright/test';

/**
 * Every element a Tab may stop on. Closed lists and inert parts match too, so the count is an upper
 * bound on the page's Tab stops.
 */
const TAB_STOPS = 'a[href], button, input, select, textarea, summary, [tabindex]';

/**
 * Presses Tab until `target` has the focus: at most once per element the page could stop on (the
 * bike list grows with the stack's data), and no further once the focus leaves the page's last
 * stop for the body.
 */
export async function tabTo(page: Page, target: Locator) {
  const bound = await page.locator(TAB_STOPS).count();
  for (let step = 0; step < bound; step += 1) {
    if (await target.evaluate((element) => element === document.activeElement)) return;
    await page.keyboard.press('Tab');
    if (await page.evaluate(() => document.activeElement === document.body)) return;
  }
}
