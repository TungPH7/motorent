import type { Locator, Page } from '@playwright/test';
import { expect, test } from './support/csp-test';
import { requiredEnv } from './support/env';
import { signIn } from './support/rental';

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

interface CardState {
  enabled: boolean;
  from: string;
  to: string;
}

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

async function readCard(page: Page, name: string): Promise<CardState> {
  const box = card(page, name);
  return {
    enabled: await box.getByRole('switch', { name: 'Bật', exact: true }).isChecked(),
    from: await box.getByLabel('Từ', { exact: true }).inputValue(),
    to: await box.getByLabel('Đến', { exact: true }).inputValue(),
  };
}

async function writeCard(page: Page, name: string, state: CardState): Promise<void> {
  const box = card(page, name);
  await box.getByLabel('Từ', { exact: true }).fill(state.from);
  await box.getByLabel('Đến', { exact: true }).fill(state.to);
  await box.getByRole('switch', { name: 'Bật', exact: true }).setChecked(state.enabled);
}

async function save(page: Page): Promise<void> {
  const answered = page.waitForResponse(
    (response) =>
      response.request().method() === 'PUT' && response.url().endsWith('/api/v1/settings/themes'),
  );
  await page.getByRole('button', { name: 'Lưu', exact: true }).click();
  expect((await answered).ok()).toBe(true);
  await expect(page.getByText('Đã lưu theme dịp lễ.')).toBeVisible();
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

  const original: Record<string, CardState> = {};
  for (const name of CARDS) original[name] = await readCard(page, name);

  try {
    // The stack runs on whatever day CI runs: Christmas is on by default and Tet or Mid-Autumn may
    // fall today, and Tet outranks fireworks. Turn the other three off so only fireworks can win.
    const now = new Date();
    for (const name of CARDS) {
      if (name === FIREWORKS_CARD) continue;
      await writeCard(page, name, { ...original[name]!, enabled: false });
    }
    await writeCard(page, FIREWORKS_CARD, {
      enabled: true,
      from: shopDay(now),
      to: shopDay(new Date(now.getTime() + FIREWORKS_DAYS * DAY_MS)),
    });
    await save(page);
    await expect(card(page, FIREWORKS_CARD).getByText('Đang bật', { exact: true })).toBeVisible();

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

    await writeCard(page, FIREWORKS_CARD, { enabled: false, from: shopDay(now), to: shopDay(now) });
    await save(page);
    await expect(card(page, FIREWORKS_CARD).getByText('Đang bật', { exact: true })).toHaveCount(0);

    await expect
      .poll(async () => htmlTag(await homePage(page)), {
        timeout: A1_POLL_TIMEOUT_MS,
        intervals: A1_POLL_INTERVALS_MS,
      })
      .not.toContain('data-theme=');
    expect(await homePage(page)).not.toContain(FIREWORKS_GREETING);
  } finally {
    // Put the shop's own settings back, so the other specs and Lighthouse see the defaults.
    await page.goto('/settings/themes');
    await expect(card(page, FIREWORKS_CARD)).toBeVisible();
    for (const name of CARDS) await writeCard(page, name, original[name]!);
    await save(page);
  }
});
