import { chatLink } from '@motorent/contracts/chat';
import type { Locator, Page } from '@playwright/test';
import { expect, test } from './support/csp-test';
import { TEST_HANDLES, TEST_PHONE } from './support/global-setup';
import { SEED_MODELS } from './support/seed';
import en from '../messages/en.json' with { type: 'json' };

/**
 * Waits until the page stops scrolling: WebKit on Linux animates a wheel scroll, so a second wheel
 * sent at once would land mid-way and the two would add up.
 */
async function scrollSettled(page: Page) {
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        let last = -1;
        let still = 0;
        const tick = () => {
          still = window.scrollY === last ? still + 1 : 0;
          last = window.scrollY;
          if (still >= 5) resolve();
          else requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }),
  );
}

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
async function tabTo(page: Page, target: Locator) {
  const bound = await page.locator(TAB_STOPS).count();
  for (let step = 0; step < bound; step += 1) {
    if (await target.evaluate((element) => element === document.activeElement)) return;
    await page.keyboard.press('Tab');
    if (await page.evaluate(() => document.activeElement === document.body)) return;
  }
}

/** How long one wheel waits for the dock to hide before the next wheel. */
const WHEEL_ANSWER_MS = 1_000;

const dock = (page: Page) => page.getByRole('complementary', { name: 'Contact us' });

/**
 * A page whose dock shows at once: on the home page it gives way to the hero and its ring chat
 * button (home-hero.spec.ts), so the dock's own behaviour is tested on the bike list.
 */
const DOCK_PAGE = (locale: 'en' | 'ko' | 'zh') => `/${locale}/bikes`;

test('the Korean page shows WhatsApp and KakaoTalk up front', async ({ page }) => {
  await page.goto(DOCK_PAGE('ko'));
  const buttons = page.getByRole('complementary', { name: '문의하기' });
  await expect(buttons.getByRole('link', { name: 'WhatsApp' })).toBeVisible();
  await expect(buttons.getByRole('link', { name: '카카오톡' })).toHaveAttribute(
    'href',
    TEST_HANDLES.KAKAOTALK,
  );
});

test('WhatsApp opens with the ready message of the page', async ({ page }) => {
  await page.goto(DOCK_PAGE('en'));
  await expect(dock(page).getByRole('link', { name: 'WhatsApp' })).toHaveAttribute(
    'href',
    chatLink('WHATSAPP', '84905000111', en.chat.prefill) ?? '',
  );
});

test('the plus lists the other apps and the call button, and Esc closes it', async ({ page }) => {
  await page.goto(DOCK_PAGE('en'));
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
  await page.goto(DOCK_PAGE('en'));
  const aside = dock(page);
  // The dock is in the server's HTML: scroll only once it answers, i.e. after hydration.
  const plus = aside.getByRole('button', { name: 'More ways to contact us' });
  await plus.click();
  await expect(plus).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(aside).toHaveAttribute('data-hidden', 'false');
  await page.mouse.move(180, 240);
  await page.mouse.wheel(0, 300);
  await scrollSettled(page);
  await expect(aside).toHaveAttribute('data-hidden', 'true');
  await page.mouse.wheel(0, -100);
  await scrollSettled(page);
  await expect(aside).toHaveAttribute('data-hidden', 'false');
});

test('WeChat opens a sheet with the shop id', async ({ page }) => {
  await page.goto(DOCK_PAGE('zh'));
  await page.getByRole('button', { name: '微信' }).click();
  const sheet = page.getByRole('dialog');
  await expect(sheet).toContainText(TEST_HANDLES.WECHAT);
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
});

test('a keyboard user reaches the chat buttons while they are hidden', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 375, height: 600 });
  await page.goto(DOCK_PAGE('en'));
  const aside = dock(page);
  const plus = aside.getByRole('button', { name: 'More ways to contact us' });
  // React has hydrated the dock (it is in the server's HTML before that).
  await page.waitForFunction(() =>
    Object.keys(document.querySelector('aside') ?? {}).some((key) => key.startsWith('__react')),
  );
  await page.mouse.move(180, 300);
  // The scroll listener starts in an effect, just after hydration: a wheel before it goes unheard
  // (seen in WebKit), so scroll on until the dock answers.
  await expect(async () => {
    await page.mouse.wheel(0, 300);
    await expect(aside).toHaveAttribute('data-hidden', 'true', { timeout: WHEEL_ANSWER_MS });
  }).toPass();
  await tabTo(page, plus);
  await expect(plus).toBeFocused();
  // Tabbing may scroll the page either way: scroll on down with the focus in the dock, so it is
  // hidden by its state and only the focus keeps it on screen.
  await page.mouse.wheel(0, 300);
  await scrollSettled(page);
  await expect(aside).toHaveAttribute('data-hidden', 'true');
  await expect(plus).toBeFocused();
  await expect(plus).toBeInViewport();
  await expect(aside).toHaveCSS('opacity', '1');
  // WebKit's Tab skips links on macOS and Windows, as Safari's does unless the guest turns it on.
  if (browserName !== 'webkit') {
    const whatsApp = aside.getByRole('link', { name: 'WhatsApp' });
    await tabTo(page, whatsApp);
    await expect(whatsApp).toBeFocused();
    await expect(whatsApp).toBeInViewport();
  }
});

test('a tap beside the buttons reaches the page, not the dock', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 700 });
  await page.goto(DOCK_PAGE('en'));
  const plus = dock(page).getByRole('button', { name: 'More ways to contact us' });
  const box = await plus.boundingBox();
  if (!box) throw new Error('no plus button');
  // Where the closed list sits: above the plus.
  const hit = await page.evaluate(
    ({ x, y }) => document.elementFromPoint(x, y)?.closest('aside') !== null,
    { x: box.x + box.width / 2, y: box.y - 40 },
  );
  expect(hit).toBe(false);
});

test('the WeChat sheet still closes after the page scrolls behind it', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 600 });
  await page.goto(DOCK_PAGE('zh'));
  await page.getByRole('button', { name: '微信' }).click();
  const sheet = page.getByRole('dialog');
  await expect(sheet).toBeVisible();
  await page.mouse.move(20, 20);
  await page.mouse.wheel(0, 300);
  await expect(page.getByRole('complementary', { name: '联系我们' })).toHaveAttribute(
    'data-hidden',
    'true',
  );
  await sheet.getByRole('button', { name: '关闭' }).click();
  await expect(sheet).toBeHidden();
});

test("a model's page names the bike in the ready message", async ({ page }) => {
  await page.goto(`/en/bikes/${SEED_MODELS.evo.slug}`);
  await expect(dock(page).getByRole('link', { name: 'WhatsApp' })).toHaveAttribute(
    'href',
    chatLink(
      'WHATSAPP',
      '84905000111',
      en.chat.prefillBike.replace('{bike}', SEED_MODELS.evo.name),
    ) ?? '',
  );
});
