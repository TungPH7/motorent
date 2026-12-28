import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { finiteAnimationsDone } from './support/animations';
import { expect, test } from './support/csp-test';
import { readToFoot } from './support/home-page';
import { SEED_MEDIA_GUIDE, SEED_MODELS } from './support/seed';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

/** The home page in two languages: its story mounts only for a reader who scrolls. */
const HOME_PAGES: readonly string[] = ['/en', '/vi'];

/** Axe's findings on the page as it stands, but for the rules left out. */
async function violations(page: Page, withoutRules: string[] = []): Promise<string[]> {
  // Text still fading in (the home hero's price card and status) would be measured at part of its
  // contrast.
  await finiteAnimationsDone(page);
  const { violations } = await new AxeBuilder({ page })
    .withTags(TAGS)
    .disableRules(withoutRules)
    .analyze();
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
          // A link that happens to stand half under the sticky header there is no small target:
          // the sizes are checked at the top.
          expect(await violations(page, ['target-size']), 'at the foot').toEqual([]);
          await page.evaluate(() => window.scrollTo(0, 0));
        }
        expect(await violations(page)).toEqual([]);
      });
    }
  });
}
