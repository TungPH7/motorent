import { slugify } from '@motorent/contracts/slug';
import type { Page } from '@playwright/test';
import { expect, test } from './support/csp-test';
import { requiredEnv } from './support/env';
import { addBike, makeContract, runId, shopInput, signIn } from './support/rental';

const MINUTE_MS = 60_000;
const DAY_MS = 24 * 60 * MINUTE_MS;
/** What the shop's map point reads back as: `formatCoordinates` of the typed pair. */
const MAP_POINT = '16.0544, 108.2022';
const REVIEW_LINK = 'https://g.page/r/fake-shop/review';

/**
 * Both browsers and both tests save the whole chat form, so each fills the channels the public-api
 * assertion expects: whoever saves last writes the same values.
 */
async function fillChannels(page: Page) {
  await page.getByLabel('Bật WhatsApp', { exact: true }).check();
  await page.getByLabel('Số WhatsApp', { exact: true }).fill('+84 905 000 111');
  await page.getByLabel('Bật Zalo', { exact: true }).check();
  await page.getByLabel('Số Zalo', { exact: true }).fill('0905 000 111');
  await page.getByLabel('Link đánh giá Google', { exact: true }).fill(REVIEW_LINK);
}

/** Each browser owns one language's second app, so the two never write the same select. */
const SECOND_APP_BY_BROWSER: Record<
  string,
  { language: string; locale: string; app: string; value: string }
> = {
  chromium: { language: 'Tiếng Hàn', locale: 'ko', app: 'LINE', value: 'LINE' },
  webkit: { language: 'Tiếng Nhật', locale: 'ja', app: 'Zalo', value: 'ZALO' },
};

interface PublicSiteBody {
  chatChannels: { app: string; handle: string }[];
}
interface PublicModelsBody {
  data: { slug: string; name: string; availability: { status: string } }[];
}

test('the owner sets the chat channels; a returned rental offers a review request; the public api shows the bike', async ({
  page,
  browserName,
}) => {
  const run = runId(browserName);
  const guest = `Gus ${run}`;
  // Due back half an hour ago: under an hour late is free, so the return form needs no fee.
  const now = new Date(Math.floor(Date.now() / MINUTE_MS) * MINUTE_MS);
  const dueBack = new Date(now.getTime() - 30 * MINUTE_MS);

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/settings');
  await signIn(page, 'chu', requiredEnv('E2E_OWNER_PASSWORD'));
  // Both browsers write the same shop name and channels: the run never depends on who was last.
  await page.getByLabel('Tên ngắn', { exact: true }).fill('Tiệm thử');
  await page.getByRole('button', { name: 'Lưu', exact: true }).click();
  await expect(page.getByText('Đã lưu cài đặt.')).toBeVisible();

  await page.getByRole('link', { name: /Kênh chat và đánh giá/ }).click();
  await fillChannels(page);
  await page.getByRole('button', { name: 'Lưu', exact: true }).click();
  await expect(page.getByText('Đã lưu kênh chat.')).toBeVisible();

  const site = (await (await page.request.get('/api/v1/public/site')).json()) as PublicSiteBody;
  expect(site.chatChannels).toEqual([
    { app: 'WHATSAPP', handle: '84905000111' },
    { app: 'ZALO', handle: '0905000111' },
  ]);

  const bike = await addBike(page, run, browserName === 'webkit' ? '43t2' : '43t1');
  await makeContract(page, {
    guest,
    phone: '+44 7700 900107',
    paperNumber: `G-${run}`,
    plate: bike.plate,
    pickupAt: shopInput(new Date(dueBack.getTime() - DAY_MS)),
    returnAt: shopInput(dueBack),
  });
  await expect(page.getByRole('link', { name: 'Xin đánh giá qua WhatsApp' })).toHaveCount(0);

  await page.getByRole('link', { name: 'Trả xe', exact: true }).click();
  await page.getByLabel('Giờ trả', { exact: true }).fill(shopInput(now));
  await page.getByLabel('Số km lúc trả', { exact: true }).fill('1300');
  await page.getByRole('button', { name: 'Lưu biên bản trả xe' }).click();
  await expect(page).toHaveURL(/\/contracts\/[^/]+$/);
  const ask = page.getByRole('link', { name: 'Xin đánh giá qua WhatsApp' });
  await expect(ask).toHaveAttribute('href', /^https:\/\/wa\.me\/447700900107\?text=/);
  const text = decodeURIComponent((await ask.getAttribute('href'))?.split('?text=')[1] ?? '');
  expect(text).toContain(guest);
  expect(text).toContain(REVIEW_LINK);

  const models = (await (
    await page.request.get('/api/v1/public/bike-models')
  ).json()) as PublicModelsBody;
  const model = models.data.find((entry) => entry.name === bike.modelName);
  expect(model).toMatchObject({
    slug: slugify(bike.modelName),
    availability: { status: 'AVAILABLE_TODAY' },
  });
});

test("the owner picks a language's second chat app", async ({ page, browserName }) => {
  const mine = SECOND_APP_BY_BROWSER[browserName];
  if (!mine) throw new Error(`No language is set aside for ${browserName}.`);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/settings/chat');
  await signIn(page, 'chu', requiredEnv('E2E_OWNER_PASSWORD'));
  const select = page.getByLabel(mine.language, { exact: true });
  const original = await select.inputValue();
  // The form sends every language, and the other browser saves the same card at the same time:
  // what this browser's save sent is checked, never what a reload reads back.
  const save = async (choice: { label: string } | { value: string }, expected: string) => {
    await select.selectOption(choice);
    await fillChannels(page);
    const sent = page.waitForRequest(
      (request) => request.method() === 'PUT' && request.url().endsWith('/api/v1/settings/chat'),
    );
    const answered = page.waitForResponse(
      (response) =>
        response.request().method() === 'PUT' && response.url().endsWith('/api/v1/settings/chat'),
    );
    await page.getByRole('button', { name: 'Lưu', exact: true }).click();
    const body = (await sent).postDataJSON() as { secondApps: Record<string, string> };
    expect(body.secondApps[mine.locale]).toBe(expected);
    expect((await answered).ok()).toBe(true);
    await expect(page.getByText('Đã lưu kênh chat.')).toBeVisible();
  };

  try {
    await save({ label: mine.app }, mine.value);
  } finally {
    // Restore this browser's language only. Each save sends the whole form, so it may write the other
    // browser's stale value; the web global setup pins every `secondApps` before the web suite.
    await page.goto('/settings/chat');
    await expect(select).toBeVisible();
    await save({ value: original }, original);
  }
});

test('the owner sets the map point and the Google rating', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/settings');
  await signIn(page, 'chu', requiredEnv('E2E_OWNER_PASSWORD'));
  const point = page.getByLabel('Vị trí trên bản đồ', { exact: true });
  await expect(point).toBeVisible();
  const originalPoint = await point.inputValue();

  // What this browser's save sent is checked, never what a reload reads back: the other browser's
  // tests save these whole forms too, with whatever they loaded.
  const savePoint = async (text: string) => {
    await point.fill(text);
    const sent = page.waitForRequest(
      (request) => request.method() === 'PUT' && request.url().endsWith('/api/v1/settings'),
    );
    const answered = page.waitForResponse(
      (response) =>
        response.request().method() === 'PUT' && response.url().endsWith('/api/v1/settings'),
    );
    await page.getByRole('button', { name: 'Lưu', exact: true }).click();
    const body = (await sent).postDataJSON() as { mapPoint: unknown };
    expect((await answered).ok()).toBe(true);
    await expect(page.getByText('Đã lưu cài đặt.')).toBeVisible();
    return body;
  };
  expect((await savePoint(MAP_POINT)).mapPoint).toEqual({ lat: 16.0544, lng: 108.2022 });

  await page.goto('/settings/chat');
  const stars = page.getByLabel('Điểm trên Google', { exact: true });
  const count = page.getByLabel('Số lượt đánh giá', { exact: true });
  await expect(stars).toBeVisible();
  const original = { stars: await stars.inputValue(), count: await count.inputValue() };
  const saveRating = async (values: { stars: string; count: string }) => {
    await fillChannels(page);
    await stars.fill(values.stars);
    await count.fill(values.count);
    const sent = page.waitForRequest(
      (request) => request.method() === 'PUT' && request.url().endsWith('/api/v1/settings/chat'),
    );
    const answered = page.waitForResponse(
      (response) =>
        response.request().method() === 'PUT' && response.url().endsWith('/api/v1/settings/chat'),
    );
    await page.getByRole('button', { name: 'Lưu', exact: true }).click();
    const body = (await sent).postDataJSON() as { googleRating: unknown };
    expect((await answered).ok()).toBe(true);
    await expect(page.getByText('Đã lưu kênh chat.')).toBeVisible();
    return body;
  };

  try {
    expect((await saveRating({ stars: '4,8', count: '120' })).googleRating).toEqual({
      stars: 4.8,
      reviewCount: 120,
    });
  } finally {
    // Put the shop's own values back. A stale restore from a parallel browser is harmless: the web
    // global setup pins and restores every one of these around its own run.
    await page.goto('/settings/chat');
    await expect(stars).toBeVisible();
    await saveRating(original);
    await page.goto('/settings');
    await expect(point).toBeVisible();
    await savePoint(originalPoint);
  }
});
