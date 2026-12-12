import { expect, type Page } from '@playwright/test';

export const PHONE_VIEWPORT = { width: 375, height: 812 };
const SHOP_TIME_ZONE = 'Asia/Ho_Chi_Minh';
const DAY_MS = 86_400_000;
/** Plate numbers have five digits; each run takes its own from the clock. */
const PLATE_DIGITS = 100_000;
export const HOTEL = 'Khách sạn Biển Xanh, Sơn Trà, Đà Nẵng';

/** Both browsers share one database that outlives the run: every name and plate is the run's own. */
export function runId(browserName: string): string {
  return `${browserName}-${Date.now().toString(36)}`;
}

/** The shop's calendar day `days` from today, `YYYY-MM-DD` (Da Nang has no daylight saving). */
export function shopDay(days: number): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: SHOP_TIME_ZONE }).format(
    new Date(Date.now() + days * DAY_MS),
  );
}

export const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const vnd = (text: string | null) => Number((text ?? '').replace(/\D/g, ''));

export async function signIn(page: Page, username: string, password: string) {
  await page.getByLabel('Tên đăng nhập', { exact: true }).fill(username);
  await page.getByLabel('Mật khẩu', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
}

/** A location, a model at the spec's prices (150k a day) and one vehicle, all the run's own. */
export async function addBike(
  page: Page,
  run: string,
  series: string,
): Promise<{ modelName: string; modelPath: string }> {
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
  const modelPath =
    (await page.getByRole('link', { name: modelName, exact: true }).getAttribute('href')) ?? '';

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
  return { modelName, modelPath };
}

/** A staff account of the run's own, made by the signed-in owner. */
export async function addStaff(
  page: Page,
  run: string,
): Promise<{ username: string; password: string }> {
  const username = `mai-${run}`;
  const password = `${username}-password`;
  await page.goto('/users/new');
  // The account form has a username field too: wait until it replaced the sign-in form.
  await expect(page.getByRole('heading', { name: 'Thêm tài khoản' })).toBeVisible();
  await page.getByLabel('Tên đăng nhập', { exact: true }).fill(username);
  await page.getByLabel('Tên hiển thị', { exact: true }).fill('Mai');
  await page.getByLabel('Mật khẩu', { exact: true }).fill(password);
  await page.getByLabel('Vai trò', { exact: true }).selectOption({ label: 'Nhân viên' });
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(page.getByText(`@${username}`)).toBeVisible();
  return { username, password };
}

/** On the hold form: a new guest known by name and phone, picked for the hold. */
export async function addGuest(page: Page, name: string, phone: string) {
  await page.getByRole('button', { name: 'Khách mới' }).click();
  await page.getByLabel('Họ tên', { exact: true }).fill(name);
  await page.getByLabel('Số điện thoại', { exact: true }).fill(phone);
  await page.getByRole('button', { name: 'Lưu khách' }).click();
  await expect(page.getByRole('button', { name: 'Đổi khách' })).toBeVisible();
}

export async function chooseVehicle(page: Page, modelName: string) {
  const select = page.getByLabel('Xe', { exact: true });
  const value = await select.locator('option', { hasText: modelName }).getAttribute('value');
  await select.selectOption(value ?? '');
}

/** Size of the test photo: small, but a real JPEG every browser decodes. */
const PHOTO_WIDTH = 64;
const PHOTO_HEIGHT = 48;

/** A photo made by the browser's own canvas: no person or place in it. */
export async function photoFile(page: Page) {
  const base64 = await page.evaluate(
    ({ width, height }) => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d');
      if (context) {
        context.fillStyle = '#c0111f';
        context.fillRect(0, 0, width, height);
      }
      return canvas.toDataURL('image/jpeg').split(',')[1] ?? '';
    },
    { width: PHOTO_WIDTH, height: PHOTO_HEIGHT },
  );
  return { name: 'photo.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(base64, 'base64') };
}
