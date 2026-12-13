import type { Contract } from '@motorent/contracts/contracts';
import type { Page } from '@playwright/test';
import { expect, test } from './support/csp-test';
import { requiredEnv } from './support/env';
import { addBike, makeContract, photoFile, runId, shopInput, signIn } from './support/rental';

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;
const isPayment = (url: URL) => /^\/api\/v1\/contracts\/[^/]+\/payments$/.test(url.pathname);
const isUpload = (url: URL) => url.pathname === '/api/v1/photos';

/** The owner, signed in, with a new bike rented out from an hour ago: ends on the contract page. */
async function rentedOut(page: Page, run: string, series: string, guest: string) {
  const now = new Date();
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await signIn(page, 'chu', requiredEnv('E2E_OWNER_PASSWORD'));
  await expect(page.getByRole('heading', { name: 'Hôm nay', level: 1 })).toBeVisible();
  const bike = await addBike(page, run, series);
  await makeContract(page, {
    guest,
    phone: '+44 7700 900111',
    paperNumber: `W-${run}-${series}`,
    plate: bike.plate,
    pickupAt: shopInput(new Date(now.getTime() - HOUR_MS)),
    returnAt: shopInput(new Date(now.getTime() + 2 * DAY_MS)),
  });
}

test('a resent payment is recorded once', async ({ page, browserName }) => {
  test.slow();
  const run = runId(browserName);
  await rentedOut(page, run, browserName === 'webkit' ? '43w1' : '43w2', `Uma ${run}`);
  const contractId = new URL(page.url()).pathname.split('/').at(-1) ?? '';

  // The first answer is lost on the way back: the api saved the payment, the phone never heard.
  let lost = false;
  await page.route(isPayment, async (route) => {
    if (lost) return route.continue();
    lost = true;
    await route.fetch();
    return route.abort();
  });
  await page.getByRole('button', { name: 'Thu tiền' }).click();
  const dialog = page.getByRole('dialog', { name: 'Thu thêm tiền thuê' });
  await dialog.getByLabel('Số tiền', { exact: true }).fill('30000');
  await dialog.getByRole('button', { name: 'Ghi khoản thu' }).click();
  await expect(page.getByRole('alert').first()).toBeVisible();
  await dialog.getByRole('button', { name: 'Ghi khoản thu' }).click();
  await expect(page.getByText('Đã ghi khoản thu.')).toBeVisible();

  const contract = (await (
    await page.request.get(`/api/v1/contracts/${contractId}`)
  ).json()) as Contract;
  expect(contract.payments.filter((payment) => payment.amountVnd === 30_000)).toHaveLength(1);
});

test('asks before signing out with a photo waiting', async ({ page, browserName }) => {
  test.slow();
  const run = runId(browserName);
  const guest = `Vera ${run}`;
  await rentedOut(page, run, browserName === 'webkit' ? '43w3' : '43w4', guest);

  await page.route(isUpload, (route) =>
    route.request().method() === 'POST' ? route.abort() : route.continue(),
  );
  await page.getByLabel('Đồng hồ km', { exact: true }).setInputFiles(await photoFile(page));
  await expect(page.getByRole('status').filter({ hasText: /Còn 1 ảnh chưa gửi/ })).toBeVisible();

  await page.getByRole('button', { name: 'Đăng xuất' }).click();
  const ask = page.getByRole('dialog', { name: 'Còn 1 ảnh chưa gửi' });
  await ask.getByRole('button', { name: 'Ở lại' }).click();
  await expect(page.getByRole('heading', { name: guest })).toBeVisible();

  await page.unroute(isUpload);
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  // On the api now (its thumbnail opens), so nothing is left to ask about.
  await expect(page.getByRole('button', { name: 'Mở ảnh 1' })).toBeVisible();
  await expect(page.getByText('Đang gửi ảnh…')).toHaveCount(0);
  await page.getByRole('button', { name: 'Đăng xuất' }).click();
  await expect(page).toHaveURL(/\/login$/);
});

test('offers a reload after a deploy', async ({ page }) => {
  await page.goto('/');
  await signIn(page, 'chu', requiredEnv('E2E_OWNER_PASSWORD'));
  await expect(page.getByRole('heading', { name: 'Hôm nay', level: 1 })).toBeVisible();
  await page.route('**/version.json', (route) =>
    route.fulfill({ json: { build: 'a-build-deployed-later' } }),
  );
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(page.getByText('Có bản mới của trang quản lý.')).toBeVisible();
  const reloaded = page.waitForEvent('load');
  await page.getByRole('button', { name: 'Tải lại' }).click();
  await reloaded;
  await expect(page.getByRole('heading', { name: 'Hôm nay', level: 1 })).toBeVisible();
});
