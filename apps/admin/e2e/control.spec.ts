import { expect, test } from './support/csp-test';
import { requiredEnv } from './support/env';
import {
  PHONE_VIEWPORT,
  addBike,
  addStaff,
  escapeRegExp,
  makeContract,
  runId,
  shopInput,
  signIn,
  vnd,
} from './support/rental';

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;

test('staff close the drawer short; the owner sees it on Hôm nay and confirms', async ({
  page,
  browserName,
}) => {
  // Setup, a contract, a closing, two sign-ins and two alerts: the longest flow of the suite.
  test.slow();
  const run = runId(browserName);
  const staffName = `Thu ${run}`;
  const paperNumber = `K-${run}`;
  const now = new Date();

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await signIn(page, 'chu', requiredEnv('E2E_OWNER_PASSWORD'));
  await expect(page.getByRole('heading', { name: 'Hôm nay', level: 1 })).toBeVisible();
  const bike = await addBike(page, run, browserName === 'webkit' ? '43k1' : '43k2');
  const staff = await addStaff(page, run, staffName);
  await page.getByRole('button', { name: 'Đăng xuất' }).click();

  await page.setViewportSize(PHONE_VIEWPORT);
  await signIn(page, staff.username, staff.password);
  await expect(page.getByRole('heading', { name: 'Hôm nay', level: 1 })).toBeVisible();
  // The bike's own km are 1.200: 1.250 on the paper is a mismatch for the owner.
  await makeContract(page, {
    guest: `Ivy ${run}`,
    phone: '+44 7700 900107',
    paperNumber,
    plate: bike.plate,
    pickupAt: shopInput(new Date(now.getTime() - HOUR_MS)),
    returnAt: shopInput(new Date(now.getTime() + 2 * DAY_MS)),
    pickupKm: 1250,
  });

  await page.goto('/cash');
  const drawer = page.getByRole('region', { name: 'Két của tôi' });
  const expected = vnd(
    await drawer
      .getByText('Số dự kiến trong két')
      .locator('xpath=following-sibling::dd[1]')
      .textContent(),
  );
  expect(expected).toBeGreaterThan(0);
  await page.getByLabel('Số tiền mặt đếm được', { exact: true }).fill(String(expected - 10_000));
  await page.getByLabel('Ghi chú', { exact: true }).fill('Thiếu 10k');
  await page.getByRole('button', { name: 'Chốt tiền' }).click();
  await expect(page.getByText('Đã chốt tiền.')).toBeVisible();
  await page.getByRole('button', { name: 'Đăng xuất' }).click();

  await page.setViewportSize({ width: 1440, height: 900 });
  await signIn(page, 'chu', requiredEnv('E2E_OWNER_PASSWORD'));
  await expect(page.getByRole('heading', { name: 'Hôm nay', level: 1 })).toBeVisible();
  const alerts = page.getByRole('region', { name: 'Cần xử lý' });
  const km = alerts
    .getByRole('listitem')
    .filter({ hasText: new RegExp(escapeRegExp(paperNumber)) });
  await expect(km).toContainText('A2 đang ghi 1.200 km, giấy ghi 1.250 km');
  const closing = alerts.getByRole('listitem').filter({ hasText: `${staffName} đã chốt` });
  await expect(closing).toContainText('Lệch -10.000 đ');

  await km.getByRole('button', { name: 'Đã xem' }).click();
  await page
    .getByRole('dialog')
    .getByLabel('Ghi chú', { exact: true })
    .fill('Chủ tiệm chạy thử xe');
  await page.getByRole('dialog').getByRole('button', { name: 'Lưu' }).click();
  await expect(km).toHaveCount(0);

  await closing.getByRole('link', { name: 'Mở' }).click();
  await expect(page).toHaveURL(/\/cash$/);
  const row = page.getByRole('listitem').filter({ hasText: staffName });
  await row.getByRole('button', { name: 'Đã nhận tiền' }).click();
  await expect(row.getByText('Đã xác nhận')).toBeVisible();
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Hôm nay', level: 1 })).toBeVisible();
  await expect(page.getByRole('listitem').filter({ hasText: `${staffName} đã chốt` })).toHaveCount(
    0,
  );
});
