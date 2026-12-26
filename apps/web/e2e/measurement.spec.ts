import type { Locator, Page } from '@playwright/test';
import { expect, test } from './support/csp-test';

/**
 * Runs only in playwright.measurement.config.ts: A1 started with SITE_INDEXING=true and the test
 * ids of scripts/measurement-ids.mjs set. Nothing leaves the machine: Google hosts are aborted and
 * gtag.js is a blank script, so what is checked is what the page pushes to `dataLayer`.
 */
const TEST_GA4_ID = 'G-TEST1234';
const TEST_ADS_ID = 'AW-123456789';
const TEST_CHAT_LABEL = 'chatLabel';
const GTAG_URL = /^https:\/\/www\.googletagmanager\.com\/gtag\/js\?id=G-TEST1234$/;
const BLANK_SCRIPT = '/* the e2e does not load the real gtag.js */';
const OTHER_GOOGLE_HOSTS = [
  'https://*.google-analytics.com/**',
  'https://*.analytics.google.com/**',
  'https://*.doubleclick.net/**',
  'https://*.googleadservices.com/**',
  'https://pagead2.googlesyndication.com/**',
  'https://www.google.com/**',
];
const CHAT_HOST_PATTERN = 'https://wa.me/**';
const NARROW_VIEWPORT = { width: 320, height: 640 };

type Entry = readonly unknown[];

/** Every call the page made to `gtag`, as the argument lists gtag.js would read from `dataLayer`. */
async function dataLayer(page: Page): Promise<Entry[]> {
  return page.evaluate(() => {
    const layer: unknown = Reflect.get(window, 'dataLayer');
    if (!Array.isArray(layer)) return [];
    return layer.map((entry: ArrayLike<unknown>) => Array.from(entry));
  });
}

function consentUpdates(layer: readonly Entry[]): unknown[] {
  return layer.filter((entry) => entry[0] === 'consent' && entry[1] === 'update').map((e) => e[2]);
}

const consentUpdate = (page: Page) =>
  expect.poll(async () => consentUpdates(await dataLayer(page)));

test.beforeEach(async ({ page }) => {
  // Registered first, so the blank gtag.js below (registered later) wins for its own address.
  for (const pattern of OTHER_GOOGLE_HOSTS) await page.route(pattern, (route) => route.abort());
  await page.route('https://www.googletagmanager.com/**', (route) =>
    route.fulfill({ status: 200, contentType: 'text/javascript', body: BLANK_SCRIPT }),
  );
  await page
    .context()
    .route(CHAT_HOST_PATTERN, (route) =>
      route.fulfill({ status: 200, contentType: 'text/html', body: '<html></html>' }),
    );
});

const banner = (page: Page) => page.getByRole('region', { name: 'Cookies' });
const dock = (page: Page) => page.getByRole('complementary', { name: 'Contact us' });

/** The page has set up gtag: Consent Mode's defaults are the first commands in `dataLayer`. */
async function waitForSetup(page: Page) {
  await expect
    .poll(async () => (await dataLayer(page)).some((entry) => entry[0] === 'consent'))
    .toBe(true);
}

test.describe('a guest in a European time zone', () => {
  test.use({ timezoneId: 'Europe/Berlin' });

  test('sees the banner; Accept grants consent and the choice is remembered', async ({ page }) => {
    await page.goto('/en');
    await expect(banner(page)).toBeVisible();
    await expect(banner(page).getByRole('link', { name: 'Privacy policy' })).toBeVisible();

    const loaded = page.waitForRequest(GTAG_URL);
    await banner(page).getByRole('button', { name: 'Accept' }).click();
    await loaded;
    await expect(banner(page)).toBeHidden();
    await consentUpdate(page).toContainEqual({
      ad_storage: 'granted',
      ad_user_data: 'granted',
      ad_personalization: 'granted',
      analytics_storage: 'granted',
    });

    await page.reload();
    await waitForSetup(page);
    await expect(banner(page)).toBeHidden();
    // The stored choice is applied again to the new page's tag.
    await consentUpdate(page).toContainEqual(expect.objectContaining({ ad_storage: 'granted' }));
  });

  test('Decline denies consent, and the footer button asks again', async ({ page }) => {
    await page.goto('/en');
    await banner(page).getByRole('button', { name: 'Decline' }).click();
    await expect(banner(page)).toBeHidden();
    await consentUpdate(page).toContainEqual(
      expect.objectContaining({ analytics_storage: 'denied' }),
    );

    await page.getByRole('button', { name: 'Cookie settings' }).click();
    await expect(banner(page)).toBeVisible();
  });

  test('does not cover the chat buttons at 320 px', async ({ page }) => {
    await page.setViewportSize(NARROW_VIEWPORT);
    // The bike list: on the home page the dock gives way to the hero until it scrolls away.
    await page.goto('/en/bikes');
    await expect(banner(page)).toBeVisible();
    await expect(dock(page)).toBeVisible();
    const bannerBox = await banner(page).boundingBox();
    if (!bannerBox) throw new Error('no banner box');

    // Only what takes taps: the closed list of more apps is `inert` (invisible, but it keeps its layout).
    const controls: Locator = dock(page).locator('a, button').and(page.locator(':not([inert] *)'));
    const total = await controls.count();
    let checked = 0;
    let plusChecked = false;
    for (let index = 0; index < total; index += 1) {
      const control = controls.nth(index);
      if (!(await control.isVisible())) continue;
      const box = await control.boundingBox();
      if (!box) continue;
      checked += 1;
      if ((await control.getAttribute('aria-label')) === 'More ways to contact us')
        plusChecked = true;
      const apart =
        box.x + box.width <= bannerBox.x ||
        bannerBox.x + bannerBox.width <= box.x ||
        box.y + box.height <= bannerBox.y ||
        bannerBox.y + bannerBox.height <= box.y;
      expect(apart, `dock control ${index} overlaps the banner`).toBe(true);
    }
    expect(checked).toBeGreaterThan(0);
    expect(plusChecked, 'the plus toggle was checked').toBe(true);
  });
});

test.describe('a guest in Vietnam', () => {
  test.use({ timezoneId: 'Asia/Ho_Chi_Minh' });

  test('sees no banner, and a click on WhatsApp counts as a lead and an Ads conversion', async ({
    page,
  }) => {
    // The bike list: on the home page the dock gives way to the hero until it scrolls away.
    await page.goto('/en/bikes');
    await waitForSetup(page);
    await expect(banner(page)).toHaveCount(0);

    await dock(page).getByRole('link', { name: 'WhatsApp' }).click();
    await expect
      .poll(async () => (await dataLayer(page)).filter((entry) => entry[0] === 'event'))
      .toEqual(
        expect.arrayContaining([
          ['event', 'generate_lead', { method: 'whatsapp', send_to: TEST_GA4_ID }],
          ['event', 'conversion', { send_to: `${TEST_ADS_ID}/${TEST_CHAT_LABEL}` }],
        ]),
      );
    const config = (await dataLayer(page)).filter((entry) => entry[0] === 'config');
    expect(config.map((entry) => entry[1])).toContain(TEST_GA4_ID);
  });
});
