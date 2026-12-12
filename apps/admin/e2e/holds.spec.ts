import type { Page } from '@playwright/test';
import { expect, test } from './support/csp-test';
import { requiredEnv } from './support/env';

const PHONE_VIEWPORT = { width: 375, height: 812 };
const SHOP_TIME_ZONE = 'Asia/Ho_Chi_Minh';
const DAY_MS = 86_400_000;
/** Plate numbers have five digits; each run takes its own from the clock. */
const PLATE_DIGITS = 100_000;
const HOTEL = 'Khách sạn Biển Xanh, Sơn Trà, Đà Nẵng';

/** Both browsers share one database that outlives the run: every name and plate is the run's own. */
function runId(browserName: string): string {
  return `${browserName}-${Date.now().toString(36)}`;
}

/** The shop's calendar day `days` from today, `YYYY-MM-DD` (Da Nang has no daylight saving). */
function shopDay(days: number): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: SHOP_TIME_ZONE }).format(
    new Date(Date.now() + days * DAY_MS),
  );
}

/** 09:00 shop time as the list shows it: "09:00", or "9:00" where the browser's locale data drops the zero; never London's "2:00". */
const NINE_AM = /(?<!\d)0?9:00/;

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const vnd = (text: string | null) => Number((text ?? '').replace(/\D/g, ''));

async function signIn(page: Page, username: string, password: string) {
  await page.getByLabel('Tên đăng nhập', { exact: true }).fill(username);
  await page.getByLabel('Mật khẩu', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
}

/** A location, a model at the spec's prices (150k a day) and one vehicle, all the run's own. */
async function addBike(page: Page, run: string, series: string): Promise<{ modelName: string }> {
  const locationName = `Cơ sở ${run}`;
  const modelName = `Lead ${run}`;
  const digits = String(Date.now() % PLATE_DIGITS).padStart(5, '0');

  await page.goto('/settings/locations');
  await page.getByLabel('Tên cơ sở', { exact: true }).fill(locationName);
  await page.getByLabel('Địa chỉ', { exact: true }).fill('1 Bạch Đằng, Đà Nẵng');
  await page.getByRole('button', { name: 'Thêm cơ sở' }).click();
  await expect(page.getByText(locationName, { exact: true })).toBeVisible();

  await page.goto('/fleet/models/new');
  await page.getByLabel('Tên dòng xe', { exact: true }).fill(modelName);
  await page.getByLabel('Dung tích', { exact: true }).fill('125');
  await page.getByLabel('Giá ngày', { exact: true }).fill('150000');
  await page.getByLabel('Giá tuần', { exact: true }).fill('900000');
  await page.getByLabel('Giá tháng', { exact: true }).fill('2500000');
  await page.getByLabel('Giá giờ', { exact: true }).fill('30000');
  await page.getByLabel('Tiền cọc', { exact: true }).fill('2000000');
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(page).toHaveURL(/\/fleet$/);

  // Straight to the form: the fleet list holds every earlier run's bikes and only grows.
  await page.goto('/fleet/vehicles/new');
  await page
    .getByLabel('Biển số', { exact: true })
    .fill(`${series} ${digits.slice(0, 3)}.${digits.slice(3)}`);
  await page.getByLabel('Dòng xe', { exact: true }).selectOption({ label: modelName });
  const location = page.getByLabel('Cơ sở', { exact: true });
  if ((await location.count()) > 0) await location.selectOption({ label: locationName });
  await page.getByLabel('Màu', { exact: true }).fill('Trắng');
  await page.getByLabel('Ngày mua', { exact: true }).fill('2026-11-02');
  await page.getByLabel('Số km hiện tại', { exact: true }).fill('1200');
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(page).toHaveURL(/\/fleet$/);
  return { modelName };
}

/** On the hold form: a new guest known by name and phone, picked for the hold. */
async function addGuest(page: Page, name: string, phone: string) {
  await page.getByRole('button', { name: 'Khách mới' }).click();
  await page.getByLabel('Họ tên', { exact: true }).fill(name);
  await page.getByLabel('Số điện thoại', { exact: true }).fill(phone);
  await page.getByRole('button', { name: 'Lưu khách' }).click();
  await expect(page.getByRole('button', { name: 'Đổi khách' })).toBeVisible();
}

async function chooseVehicle(page: Page, modelName: string) {
  const select = page.getByLabel('Xe', { exact: true });
  const value = await select.locator('option', { hasText: modelName }).getAttribute('value');
  await select.selectOption(value ?? '');
}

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
  const staffUsername = `mai-${runId(browserName)}`;
  const staffPassword = `${staffUsername}-password`;

  await page.goto('/users/new');
  await signIn(page, 'chu', requiredEnv('E2E_OWNER_PASSWORD'));
  // The account form has a username field too: wait until it replaced the sign-in form.
  await expect(page.getByRole('heading', { name: 'Thêm tài khoản' })).toBeVisible();
  await page.getByLabel('Tên đăng nhập', { exact: true }).fill(staffUsername);
  await page.getByLabel('Tên hiển thị', { exact: true }).fill('Mai');
  await page.getByLabel('Mật khẩu', { exact: true }).fill(staffPassword);
  await page.getByLabel('Vai trò', { exact: true }).selectOption({ label: 'Nhân viên' });
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(page.getByText(`@${staffUsername}`)).toBeVisible();
  await page.getByRole('button', { name: 'Đăng xuất' }).click();

  await page.setViewportSize(PHONE_VIEWPORT);
  await signIn(page, staffUsername, staffPassword);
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
  await expect(more.getByRole('link', { name: 'Xe', exact: true })).toBeVisible();
  await expect(more.getByRole('link', { name: 'Cài đặt' })).toHaveCount(0);
  await more.getByRole('link', { name: 'Xe', exact: true }).click();
  await expect(page).toHaveURL(/\/fleet$/);
  await expect(more).toHaveCount(0);
});
