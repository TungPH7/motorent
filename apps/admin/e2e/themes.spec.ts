import type { Locator, Page } from '@playwright/test';
import { expect, test } from './support/csp-test';
import { requiredEnv } from './support/env';
import { signIn } from './support/rental';
import { CSRF_HEADER, CSRF_HEADER_VALUE } from '@motorent/contracts/http';
import type { ThemeSettings } from '@motorent/contracts/themes';

const SHOP_TIME_ZONE = 'Asia/Ho_Chi_Minh';
const DAY_MS = 24 * 60 * 60_000;
const FIREWORKS_DAYS = 30;
/** A1 of the stack of infra/compose.local.yaml; E2E_WEB_URL points the test elsewhere. */
const WEB_URL = (process.env.E2E_WEB_URL ?? 'http://127.0.0.1:3000').replace(/\/+$/, '');
/** A1 keeps the site data about 45 s and the api adds 15 s, so a change can take a minute to show. */
const A1_POLL_TIMEOUT_MS = 120_000;
const A1_POLL_INTERVALS_MS = [1_000, 2_000, 5_000];

const CARDS = [
  'Tết Nguyên Đán',
  'Lễ hội Pháo hoa Quốc tế Đà Nẵng',
  'Trung thu',
  'Giáng sinh và Năm mới',
];
const FIREWORKS_CARD = 'Lễ hội Pháo hoa Quốc tế Đà Nẵng';
const FIREWORKS_GREETING = 'Da Nang fireworks season is here!';

/** A day as `YYYY-MM-DD` on the shop's clock, the way the date inputs and the api take it. */
function shopDay(at: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: SHOP_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(at);
}

const card = (page: Page, name: string): Locator => page.getByRole('group', { name, exact: true });

const toggle = (page: Page, name: string): Locator =>
  card(page, name).getByRole('switch', { name: 'Bật', exact: true });

async function setFireworks(page: Page, enabled: boolean, from: string, to: string): Promise<void> {
  const box = card(page, FIREWORKS_CARD);
  await box.getByLabel('Từ', { exact: true }).fill(from);
  await box.getByLabel('Đến', { exact: true }).fill(to);
  await toggle(page, FIREWORKS_CARD).setChecked(enabled);
}

async function save(page: Page): Promise<void> {
  const answered = page.waitForResponse(
    (response) =>
      response.request().method() === 'PUT' && response.url().endsWith('/api/v1/settings/themes'),
  );
  await page.getByRole('button', { name: 'Lưu', exact: true }).click();
  expect((await answered).ok()).toBe(true);
}

/** The home page's `<html>` tag and body, as A1 renders them for a guest right now. */
async function homePage(page: Page): Promise<string> {
  const response = await page.request.get(`${WEB_URL}/en`);
  expect(response.ok()).toBe(true);
  return response.text();
}

const htmlTag = (html: string): string => /<html\b[^>]*>/.exec(html)?.[0] ?? '';

test('the owner turns the fireworks theme on and off; A1 follows', async ({
  page,
  browserName,
}) => {
  // Both browsers save the same whole form; one browser keeps the run free of a settings race.
  test.skip(browserName !== 'chromium', 'The theme settings are shared by both browsers.');
  test.setTimeout(6 * 60_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/settings/themes');
  await signIn(page, 'chu', requiredEnv('E2E_OWNER_PASSWORD'));
  await expect(card(page, FIREWORKS_CARD)).toBeVisible();

  // The shop's own settings, read from the api: the restore never depends on what the screen shows.
  const read = await page.request.get('/api/v1/settings');
  expect(read.ok()).toBe(true);
  const original = ((await read.json()) as { themes: ThemeSettings }).themes;

  try {
    // The stack runs on whatever day CI runs: Christmas, Tet or Mid-Autumn may be on today, and Tet
    // outranks fireworks. Turn the other three off so only fireworks can win.
    const now = new Date();
    for (const name of CARDS) {
      if (name !== FIREWORKS_CARD) await toggle(page, name).setChecked(false);
    }
    await setFireworks(
      page,
      true,
      shopDay(now),
      shopDay(new Date(now.getTime() + FIREWORKS_DAYS * DAY_MS)),
    );
    await save(page);

    // Not the "Đang bật" badge: A2 reads /public/site through the browser cache (max-age 15).
    const site = (await (await page.request.get('/api/v1/public/site')).json()) as {
      activeTheme: string | null;
    };
    expect(site.activeTheme).toBe('FIREWORKS');

    await expect
      .poll(async () => htmlTag(await homePage(page)), {
        timeout: A1_POLL_TIMEOUT_MS,
        intervals: A1_POLL_INTERVALS_MS,
      })
      .toContain('data-theme="fireworks"');
    expect(await homePage(page)).toContain(FIREWORKS_GREETING);

    await setFireworks(page, false, shopDay(now), shopDay(now));
    await save(page);

    await expect
      .poll(async () => htmlTag(await homePage(page)), {
        timeout: A1_POLL_TIMEOUT_MS,
        intervals: A1_POLL_INTERVALS_MS,
      })
      .not.toContain('data-theme=');
    expect(await homePage(page)).not.toContain(FIREWORKS_GREETING);
  } finally {
    // Put the shop's own settings back, so the other specs and Lighthouse see the defaults. A failed
    // restore is logged, never thrown: it must not hide the assertion error that got us here.
    const failure = await page.request
      .put('/api/v1/settings/themes', {
        data: original,
        headers: { [CSRF_HEADER]: CSRF_HEADER_VALUE },
      })
      .then((restored) => (restored.ok() ? null : `PUT answered ${restored.status()}`))
      .catch((error: unknown) => String(error));
    if (failure !== null) {
      console.error('Could not restore the theme settings:', failure);
      test.info().annotations.push({ type: 'theme-restore-failed', description: failure });
    }
  }
});
