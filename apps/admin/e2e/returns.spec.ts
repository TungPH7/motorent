import { expect, test } from './support/csp-test';
import { requiredEnv } from './support/env';
import {
  addBike,
  escapeRegExp,
  makeContract,
  runId,
  shopDay,
  shopInput,
  signIn,
} from './support/rental';

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;
/** `YYYY-MM-DD`, the date part of a shop time field. */
const DATE_LENGTH = 10;

test('owner takes a bike back three hours late with a lost helmet, from the deposit', async ({
  page,
  browserName,
}) => {
  const run = runId(browserName);
  const guest = `Fay ${run}`;
  const helmet = `Mất mũ ${run}`;
  // Due back three hours ago, on a whole minute: the late fee is exactly three hours.
  const now = new Date(Math.floor(Date.now() / MINUTE_MS) * MINUTE_MS);
  const dueBack = new Date(now.getTime() - 3 * HOUR_MS);

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/settings/fees');
  await signIn(page, 'chu', requiredEnv('E2E_OWNER_PASSWORD'));
  await page.getByLabel('Tên khoản phí', { exact: true }).fill(helmet);
  await page.getByLabel('Số tiền', { exact: true }).fill('100000');
  await page.getByRole('button', { name: 'Thêm khoản phí' }).click();
  await expect(page.getByText(helmet, { exact: true })).toBeVisible();
  const bike = await addBike(page, run, browserName === 'webkit' ? '43r1' : '43s1');

  await makeContract(page, {
    guest,
    phone: '+44 7700 900106',
    paperNumber: `R-${run}`,
    plate: bike.plate,
    pickupAt: shopInput(new Date(dueBack.getTime() - 3 * DAY_MS)),
    returnAt: shopInput(dueBack),
  });

  await page.getByRole('link', { name: 'Trả xe', exact: true }).click();
  await page.getByLabel('Giờ trả', { exact: true }).fill(shopInput(now));
  await page.getByLabel('Số km lúc trả', { exact: true }).fill('1400');
  await expect(page.getByText('Phí trả trễ niêm yết: 90.000 đ')).toBeVisible();
  await page.getByRole('button', { name: 'Thêm mục bảng phí' }).click();
  const item = page.getByLabel('Mục', { exact: true });
  const value = await item.locator('option', { hasText: helmet }).getAttribute('value');
  await item.selectOption(value ?? '');
  await expect(page.getByText('Trừ vào cọc: 190.000 đ')).toBeVisible();
  await expect(page.getByText('Hoàn cọc: 1.810.000 đ')).toBeVisible();
  await page.getByRole('button', { name: 'Lưu biên bản trả xe' }).click();
  await expect(page).toHaveURL(/\/contracts\/[^/]+$/);
  await expect(page.getByText('Hoàn cọc 1.810.000 đ · Tiền mặt ở quầy')).toBeVisible();

  await page.goto('/contracts?status=RETURNED');
  await expect(page.getByRole('link', { name: new RegExp(escapeRegExp(guest)) })).toBeVisible();

  // The calendar opens on a week from today. Between midnight and 03:00 shop time the rental ended
  // yesterday, so it sits in the week before.
  const endedYesterday = shopInput(dueBack).slice(0, DATE_LENGTH) < shopDay(0);
  await page.goto('/calendar');
  if (endedYesterday) await page.getByRole('button', { name: 'Tuần trước', exact: true }).click();
  await expect(page.getByRole('link', { name: new RegExp(escapeRegExp(guest)) })).toHaveAttribute(
    'data-status',
    'RETURNED',
  );
});
