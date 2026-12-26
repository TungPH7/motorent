import AxeBuilder from '@axe-core/playwright';
import { finiteAnimationsDone } from './support/animations';
import { expect, test } from './support/csp-test';
import { SEED_MEDIA_GUIDE, SEED_MODELS } from './support/seed';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`${colorScheme} mode`, () => {
    test.use({ colorScheme });

    for (const path of [
      '/en',
      '/vi',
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
        // Text still fading in (the home hero's price card and status) would be measured at part
        // of its contrast.
        await finiteAnimationsDone(page);
        const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
        expect(
          violations.map(
            (violation) => `${violation.id}: ${violation.nodes.map((n) => n.target).join(' | ')}`,
          ),
        ).toEqual([]);
      });
    }
  });
}
