import type { Page } from '@playwright/test';
import { expect, test } from './support/csp-test';

declare global {
  interface Window {
    __modeAtFirstContent?: string | null;
  }
}

/**
 * Records data-mode at the moment the first page content (the header, or the 404's heading)
 * enters the document: before that the browser has painted nothing of the page.
 */
async function watchFirstFrame(page: Page) {
  await page.addInitScript(() => {
    const observer = new MutationObserver(() => {
      if (!document.querySelector('header, h1')) return;
      window.__modeAtFirstContent = document.documentElement.getAttribute('data-mode');
      observer.disconnect();
    });
    observer.observe(document, { childList: true, subtree: true });
  });
}

/** The light or dark switch is inside the header's language menu. */
const openMenu = (page: Page) => page.getByRole('banner').locator('summary').click();

const modeAtFirstContent = (page: Page) => page.evaluate(() => window.__modeAtFirstContent);

test.describe('on a device set to dark', () => {
  test.use({ colorScheme: 'dark' });

  for (const path of ['/en', '/vi', '/en/khong-co']) {
    test(`${path} is dark from the first frame`, async ({ page }) => {
      await watchFirstFrame(page);
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      expect(await modeAtFirstContent(page)).toBe('dark');
    });
  }

  test('a guest who picks light gets light again after a reload and in another language', async ({
    page,
  }) => {
    await watchFirstFrame(page);
    await page.goto('/en');
    await openMenu(page);
    await page.getByRole('button', { name: 'Switch to light mode' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-mode', 'light');
    await page.reload();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(await modeAtFirstContent(page)).toBe('light');
    await page.goto('/ja');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(await modeAtFirstContent(page)).toBe('light');
    await openMenu(page);
    await expect(page.getByRole('button', { name: 'ダークモードに切り替え' })).toBeVisible();
  });
});

test('on a light device a guest can switch to dark', async ({ page }) => {
  await page.goto('/en');
  await expect(page.locator('html')).toHaveAttribute('data-mode', 'light');
  await openMenu(page);
  await page.getByRole('button', { name: 'Switch to dark mode' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-mode', 'dark');
  await expect(page.getByRole('button', { name: 'Switch to light mode' })).toBeVisible();
});
