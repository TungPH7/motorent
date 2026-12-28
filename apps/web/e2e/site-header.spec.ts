import { expect, test } from './support/csp-test';

const PHONE = { width: 390, height: 844 };
const DESKTOP = { width: 1440, height: 900 };

test.describe('the header', () => {
  test('on a phone keeps the pages, the languages and the light switch in one menu', async ({
    page,
  }) => {
    await page.setViewportSize(PHONE);
    await page.goto('/en');
    const banner = page.getByRole('banner');
    const button = banner.locator('summary');
    await expect(button).toHaveText(/Menu/);
    await expect(banner.getByRole('link', { name: 'Bikes' })).toBeHidden();
    await button.click();
    await expect(banner.getByRole('link', { name: 'Bikes' })).toBeVisible();
    await expect(banner.getByRole('link', { name: 'Français' })).toBeVisible();
    await expect(banner.getByRole('button', { name: /Switch to (dark|light) mode/ })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(banner.getByRole('link', { name: 'Bikes' })).toBeHidden();
    await expect(button).toBeFocused();
    // A choice closes the menu too: the header stays while the page under it changes.
    await button.click();
    await banner.getByRole('link', { name: 'Prices' }).click();
    await expect(page).toHaveURL(/\/en\/prices$/);
    await expect(banner.getByRole('link', { name: 'Prices' })).toBeHidden();
  });

  test('on a wide screen shows the pages in a pill and scrolls away with the page', async ({
    page,
  }) => {
    await page.setViewportSize(DESKTOP);
    await page.goto('/en');
    const banner = page.getByRole('banner');
    await expect(banner.getByRole('link', { name: 'Bikes' })).toBeVisible();
    await expect(banner.locator('summary')).toHaveText(/EN · Language/);
    // The stage starts at the top of the page, under the header.
    const stage = await page.locator('main > section').first().boundingBox();
    expect(stage?.y).toBe(0);
    await page.evaluate(() => window.scrollTo(0, window.innerHeight));
    await expect(banner).not.toBeInViewport();
  });
});

test.describe('without script', () => {
  test.use({ javaScriptEnabled: false });

  test('the menu still opens', async ({ page }) => {
    await page.setViewportSize(PHONE);
    await page.goto('/en');
    const banner = page.getByRole('banner');
    await banner.locator('summary').click();
    await expect(banner.getByRole('link', { name: 'Prices' })).toBeVisible();
  });
});
