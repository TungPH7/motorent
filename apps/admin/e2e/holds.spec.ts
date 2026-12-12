import type { Page } from '@playwright/test';
import { expect, test } from './support/csp-test';
import { requiredEnv } from './support/env';
import {
  addBike,
  addGuest,
  addStaff,
  chooseVehicle,
  escapeRegExp,
  HOTEL,
  PHONE_VIEWPORT,
  runId,
  shopDay,
  signIn,
  vnd,
} from './support/rental';

/** 09:00 shop time as the list shows it: "09:00", or "9:00" where the browser's locale data drops the zero; never London's "2:00". */
const NINE_AM = /(?<!\d)0?9:00/;

/** The amount on a row of the quote ("Giá thuê", "Phí giao", "Tổng"). */
const quoted = (page: Page, term: string) =>
  page.locator('dt', { hasText: term }).locator('xpath=following-sibling::dd[1]');

test('owner holds a bike with delivery, accepts a clash, and cancels from the calendar', async ({
  page,
  browserName,
}) => {
  const run = runId(browserName);
  const anna = `Anna ${run}`;
  const ben = `Ben ${run}`;
  const tomorrow = shopDay(1);

  await page.goto('/holds');
  await signIn(page, 'chu', requiredEnv('E2E_OWNER_PASSWORD'));
  await expect(page.getByRole('heading', { name: 'Đơn giữ' })).toBeVisible();
  const { modelName } = await addBike(page, run, browserName === 'webkit' ? '43e1' : '43d1');

  await page.goto('/holds');
  await page.getByRole('link', { name: 'Giữ xe', exact: true }).click();
  await addGuest(page, anna, '+44 7700 900101');
  await chooseVehicle(page, modelName);
  await page.getByLabel('Giờ nhận', { exact: true }).fill(`${tomorrow}T09:00`);
  await page.getByLabel('Giờ trả', { exact: true }).fill(`${shopDay(4)}T09:00`);
  await expect(quoted(page, 'Giá thuê')).toHaveText('450.000 đ');

  // The local stack has no distance key: staff type the km.
  await page.getByRole('switch', { name: 'Giao tận nơi' }).check();
  await page.getByLabel('Địa chỉ giao', { exact: true }).fill(HOTEL);
  await page.getByRole('button', { name: 'Tính quãng đường' }).click();
  await expect(page.getByText('Chưa tính được quãng đường. Hãy nhập số km.')).toBeVisible();
  await page.getByLabel('Quãng đường', { exact: true }).fill('3,4');
  // The fee follows the shop's settings (another test may change the price per km).
  await expect(quoted(page, 'Phí giao')).toHaveText(/^[1-9][\d.]* đ$/);
  const fee = vnd(await quoted(page, 'Phí giao').textContent());
  expect(vnd(await quoted(page, 'Tổng').textContent())).toBe(450_000 + fee);
  await page.getByRole('button', { name: 'Giữ xe', exact: true }).click();
  await expect(page).toHaveURL(/\/holds$/);
  const annaHold = page.getByRole('link', { name: new RegExp(escapeRegExp(anna)) });
  await expect(annaHold).toContainText(NINE_AM);
  await expect(annaHold).toContainText('Giao xe');

  // A second guest on the same bike at the same time: staff see whose hold it clashes with.
  await page.getByRole('link', { name: 'Giữ xe', exact: true }).click();
  await addGuest(page, ben, '+44 7700 900102');
  await chooseVehicle(page, modelName);
  await page.getByLabel('Giờ nhận', { exact: true }).fill(`${tomorrow}T10:00`);
  await page.getByLabel('Giờ trả', { exact: true }).fill(`${shopDay(3)}T10:00`);
  await page.getByRole('button', { name: 'Giữ xe', exact: true }).click();
  const warning = page.getByRole('alert').filter({ hasText: 'Xe đã bận' });
  await expect(warning).toContainText(anna);
  await warning.getByRole('button', { name: 'Vẫn giữ xe' }).click();
  await expect(page).toHaveURL(/\/holds$/);

  await page.getByRole('link', { name: 'Lịch xe' }).click();
  const lane = page.getByRole('group', { name: new RegExp(escapeRegExp(modelName)) });
  await expect(lane.getByRole('link', { name: new RegExp(escapeRegExp(anna)) })).toBeVisible();
  await lane.getByRole('link', { name: new RegExp(escapeRegExp(ben)) }).click();
  await expect(page.getByRole('heading', { name: ben })).toBeVisible();
  await page.getByRole('button', { name: 'Hủy đơn', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Hủy đơn giữ này?' });
  await dialog.getByLabel('Lý do hủy', { exact: true }).fill('Khách đổi lịch');
  await dialog.getByRole('button', { name: 'Hủy đơn này' }).click();
  await expect(page).toHaveURL(/\/holds$/);
  await expect(annaHold).toBeVisible();
  await expect(page.getByRole('link', { name: new RegExp(escapeRegExp(ben)) })).toHaveCount(0);
  await page.getByRole('link', { name: 'Đã hủy' }).click();
  await expect(page.getByRole('link', { name: new RegExp(escapeRegExp(ben)) })).toContainText(
    'Khách đổi lịch',
  );
});

test.describe('on a laptop set to London time', () => {
  test.use({ timezoneId: 'Europe/London' });

  test('the times typed and shown stay on the shop clock', async ({ page, browserName }) => {
    const run = runId(browserName);
    const guest = `Chloe ${run}`;
    const day = shopDay(10);

    await page.goto('/holds');
    await signIn(page, 'chu', requiredEnv('E2E_OWNER_PASSWORD'));
    await expect(page.getByRole('heading', { name: 'Đơn giữ' })).toBeVisible();
    const { modelName } = await addBike(page, run, browserName === 'webkit' ? '43g1' : '43f1');

    await page.goto('/holds/new');
    await addGuest(page, guest, '+44 7700 900103');
    await chooseVehicle(page, modelName);
    await page.getByLabel('Giờ nhận', { exact: true }).fill(`${day}T09:00`);
    await page.getByLabel('Giờ trả', { exact: true }).fill(`${shopDay(11)}T09:00`);
    await page.getByRole('button', { name: 'Giữ xe', exact: true }).click();
    await expect(page).toHaveURL(/\/holds$/);
    const hold = page.getByRole('link', { name: new RegExp(escapeRegExp(guest)) });
    await expect(hold).toContainText(NINE_AM);
    await hold.click();
    await expect(page.getByLabel('Giờ nhận', { exact: true })).toHaveValue(`${day}T09:00`);
  });
});

test('staff on a phone reach the calendar, holds and the rest under "Thêm"', async ({
  page,
  browserName,
}) => {
  await page.goto('/holds');
  await signIn(page, 'chu', requiredEnv('E2E_OWNER_PASSWORD'));
  await expect(page.getByRole('heading', { name: 'Đơn giữ' })).toBeVisible();
  const staff = await addStaff(page, runId(browserName));
  await page.getByRole('button', { name: 'Đăng xuất' }).click();

  await page.setViewportSize(PHONE_VIEWPORT);
  await signIn(page, staff.username, staff.password);
  const dock = page.getByRole('navigation', { name: 'Điều hướng chính' });
  for (const name of ['Hôm nay', 'Lịch xe', 'Đơn giữ', 'Khách']) {
    await expect(dock.getByRole('link', { name, exact: true })).toBeVisible();
  }
  await expect(dock.getByRole('link', { name: 'Xe', exact: true })).toBeHidden();

  await dock.getByRole('link', { name: 'Lịch xe', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Lịch xe' })).toBeVisible();
  // Nothing on the calendar runs off a phone's screen.
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
  await dock.getByRole('link', { name: 'Đơn giữ', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Đơn giữ' })).toBeVisible();

  await dock.getByRole('button', { name: 'Thêm', exact: true }).click();
  const more = page.getByRole('list', { name: 'Các mục khác' });
  await expect(more.getByRole('link', { name: 'Hợp đồng', exact: true })).toBeVisible();
  await expect(more.getByRole('link', { name: 'Xe', exact: true })).toBeVisible();
  await expect(more.getByRole('link', { name: 'Cài đặt' })).toHaveCount(0);
  await more.getByRole('link', { name: 'Xe', exact: true }).click();
  await expect(page).toHaveURL(/\/fleet$/);
  await expect(more).toHaveCount(0);
});
