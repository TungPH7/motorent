import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { finiteAnimationsDone } from './support/animations';
import { expect, test } from './support/csp-test';
import { readToFoot } from './support/home-page';
import { SEED_MEDIA_GUIDE, SEED_MODELS } from './support/seed';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

/** The home page in two languages: its story mounts only for a reader who scrolls. */
const HOME_PAGES: readonly string[] = ['/en', '/vi'];

const PHONE = { width: 390, height: 844 };

/** Each menu of the site, closed in the checks of whole pages, and the screen it is opened on. */
const MENUS = [
  { name: 'the phone menu', landmark: 'banner', phone: true },
  { name: 'the language menu', landmark: 'banner', phone: false },
  { name: "the footer's language menu", landmark: 'contentinfo', phone: false },
  { name: "the footer's language menu on a phone", landmark: 'contentinfo', phone: true },
] as const;

interface AxeScope {
  /** Rules left out. */
  withoutRules?: string[];
  /** The one part of the page to check; the whole page when left out. */
  within?: string;
}

/** Axe's findings on the page as it stands, but for the rules left out. */
async function violations(page: Page, { withoutRules = [], within }: AxeScope = {}) {
  // Text still fading in (the home hero's price card and status) would be measured at part of its
  // contrast.
  await finiteAnimationsDone(page);
  const axe = new AxeBuilder({ page }).withTags(TAGS).disableRules(withoutRules);
  const { violations } = await (within === undefined ? axe : axe.include(within)).analyze();
  return violations.map(
    (violation) => `${violation.id}: ${violation.nodes.map((n) => n.target).join(' | ')}`,
  );
}

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`${colorScheme} mode`, () => {
    test.use({ colorScheme });

    for (const path of [
      ...HOME_PAGES,
      '/en/khong-co',
      '/en/bikes',
      `/en/bikes/${SEED_MODELS.evo.slug}`,
      '/en/prices',
      `/en/guides/${SEED_MEDIA_GUIDE.slug}`,
      '/en/guides/topics/road-trips',
      '/en/privacy',
      '/ko/bikes',
    ]) {
      test(`${path} has no WCAG 2.2 AA violation`, async ({ page }) => {
        await page.goto(path);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        if (HOME_PAGES.includes(path)) {
          await readToFoot(page);
          // At the foot every frame has printed, drawn and stamped all it has: back at the top the
          // browsers that tie motion to the scroll take most of it off again, and Axe skips it.
          // A link that happens to stand half under a chat button there is no small target: the
          // sizes are checked at the top.
          expect(await violations(page, { withoutRules: ['target-size'] }), 'at the foot').toEqual(
            [],
          );
          await page.evaluate(() => window.scrollTo(0, 0));
        }
        expect(await violations(page)).toEqual([]);
      });
    }

    for (const { name, landmark, phone } of MENUS) {
      test(`${name} has no WCAG 2.2 AA violation when open`, async ({ page }) => {
        if (phone) await page.setViewportSize(PHONE);
        await page.goto('/en/prices');
        const region = page.getByRole(landmark);
        await region.scrollIntoViewIfNeeded();
        await region.locator('summary').click();
        await expect(region.getByRole('link', { name: 'Tiếng Việt' })).toBeVisible();
        await expect(
          region.getByRole('button', { name: /Switch to (dark|light) mode/ }),
        ).toBeVisible();
        // The open menu lies over what is behind it: a button of which it leaves an edge in sight is no
        // small target. The menu's own sizes are checked by themselves, the page's with it closed.
        expect(await violations(page, { withoutRules: ['target-size'] })).toEqual([]);
        expect(await violations(page, { within: 'details[open]' }), 'the menu').toEqual([]);
      });
    }
  });
}
