import { chatLink } from '@motorent/contracts/chat';
import type { Page } from '@playwright/test';
import { expect, test } from './support/csp-test';
import { TEST_HANDLES, TEST_PHONE } from './support/global-setup';
import en from '../messages/en.json' with { type: 'json' };

const dock = (page: Page) => page.getByRole('complementary', { name: 'Contact us' });

test('the Korean page shows WhatsApp and KakaoTalk up front', async ({ page }) => {
  await page.goto('/ko');
  const buttons = page.getByRole('complementary', { name: '문의하기' });
  await expect(buttons.getByRole('link', { name: 'WhatsApp' })).toBeVisible();
  await expect(buttons.getByRole('link', { name: '카카오톡' })).toHaveAttribute(
    'href',
    TEST_HANDLES.KAKAOTALK,
  );
});

test('WhatsApp opens with the ready message of the page', async ({ page }) => {
  await page.goto('/en');
  await expect(dock(page).getByRole('link', { name: 'WhatsApp' })).toHaveAttribute(
    'href',
    chatLink('WHATSAPP', '84905000111', en.chat.prefill) ?? '',
  );
});

test('the plus lists the other apps and the call button, and Esc closes it', async ({ page }) => {
  await page.goto('/en');
  const plus = dock(page).getByRole('button', { name: 'More ways to contact us' });
  await plus.click();
  await expect(plus).toHaveAttribute('aria-expanded', 'true');
  await expect(dock(page).getByRole('link', { name: 'Call us' })).toHaveAttribute(
    'href',
    `tel:${TEST_PHONE.replace(/[^\d+]/g, '')}`,
  );
  await expect(dock(page).getByRole('link', { name: 'Zalo' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(plus).toHaveAttribute('aria-expanded', 'false');
  await expect(plus).toBeFocused();
});

test('the buttons hide while scrolling down and come back on the way up', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 480 });
  await page.goto('/en');
  const aside = dock(page);
  // The dock is in the server's HTML: scroll only once it answers, i.e. after hydration.
  const plus = aside.getByRole('button', { name: 'More ways to contact us' });
  await plus.click();
  await expect(plus).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(aside).toHaveAttribute('data-hidden', 'false');
  await page.mouse.move(180, 240);
  await page.mouse.wheel(0, 300);
  await expect(aside).toHaveAttribute('data-hidden', 'true');
  await page.mouse.wheel(0, -100);
  await expect(aside).toHaveAttribute('data-hidden', 'false');
});

test('WeChat opens a sheet with the shop id', async ({ page }) => {
  await page.goto('/zh');
  await page.getByRole('button', { name: '微信' }).click();
  const sheet = page.getByRole('dialog');
  await expect(sheet).toContainText(TEST_HANDLES.WECHAT);
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
});
