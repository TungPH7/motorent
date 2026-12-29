import { expect, test } from './support/csp-test';
import { requiredEnv } from './support/env';

const PHONE_VIEWPORT = { width: 375, height: 812 };
/** Plate numbers have five digits; each run takes its own from the clock. */
const PLATE_DIGITS = 100_000;

test('owner sets up the shop and its fleet; staff flag maintenance and stay out of settings', async ({
  page,
  browserName,
}) => {
  const ownerPassword = requiredEnv('E2E_OWNER_PASSWORD');
  // Both browsers share one database that outlives the run: every name and plate is the run's own.
  const run = `${browserName}-${Date.now().toString(36)}`;
  const locationName = `Cơ sở ${run}`;
  const modelName = `Lead ${run}`;
  const digits = String(Date.now() % PLATE_DIGITS).padStart(5, '0');
  const series = browserName === 'webkit' ? '43c1' : '43b1';
  const plate = `${series} ${digits.slice(0, 3)}.${digits.slice(3)}`;
  const staffUsername = `ha-${run}`;
  const staffPassword = `${staffUsername}-password`;

  await page.goto('/settings');
  await page.getByLabel('Tên đăng nhập', { exact: true }).fill('chu');
  await page.getByLabel('Mật khẩu', { exact: true }).fill(ownerPassword);
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await expect(page.getByRole('heading', { name: 'Cài đặt' })).toBeVisible();
  // A field with a hint under it does not stretch the fields beside it.
  const nameHeight = (await page.getByLabel('Tên tiệm', { exact: true }).boundingBox())?.height;
  const shortNameHeight = (await page.getByLabel('Tên ngắn', { exact: true }).boundingBox())
    ?.height;
  expect(nameHeight).toBe(shortNameHeight);

  // Delivery: 20.000 đ per km past the free distance.
  const feePerKm = page.getByLabel('Tiền mỗi km', { exact: true });
  await feePerKm.fill('20000');
  await expect(feePerKm).toHaveValue('20.000');
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(page.getByRole('status')).toContainText('Đã lưu cài đặt.');

  await page.getByRole('link', { name: /Cơ sở/ }).click();
  await page.getByLabel('Tên cơ sở', { exact: true }).fill(locationName);
  await page.getByLabel('Địa chỉ', { exact: true }).fill('1 Bạch Đằng, Đà Nẵng');
  await page.getByRole('button', { name: 'Thêm cơ sở' }).click();
  await expect(page.getByText(locationName, { exact: true })).toBeVisible();

  // A model with the prices of the spec's example.
  await page.goto('/fleet/models/new');
  await page.getByLabel('Tên dòng xe', { exact: true }).fill(modelName);
  await page.getByLabel('Dung tích', { exact: true }).fill('125');
  // A number field with a long unit stays inside its grid column.
  const overflow = await page.getByLabel('Tốc độ tối đa', { exact: true }).evaluate((input) => {
    const field = input.parentElement?.parentElement;
    const box = input.parentElement;
    if (!field || !box) return Number.NaN;
    return box.getBoundingClientRect().right - field.getBoundingClientRect().right;
  });
  expect(overflow).toBeLessThanOrEqual(0);
  await page.getByLabel('Giá ngày', { exact: true }).fill('150000');
  await page.getByLabel('Giá tuần', { exact: true }).fill('900000');
  await page.getByLabel('Giá tháng', { exact: true }).fill('2500000');
  await page.getByLabel('Giá giờ', { exact: true }).fill('30000');
  const deposit = page.getByLabel('Tiền cọc', { exact: true });
  await deposit.fill('2000000');
  // The box around a money field draws the focus ring; the bare input inside draws none.
  await expect(deposit).toHaveCSS('outline-style', 'none');
  await expect(page.getByRole('row', { name: /^10 ngày / })).toContainText('1.286.000 đ');
  await expect(page.getByRole('row', { name: /^20 ngày / })).toContainText('đã áp trần giá');
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(page).toHaveURL(/\/fleet$/);
  await expect(page.getByRole('region', { name: modelName })).toContainText('2.500.000 đ');

  // A vehicle, its plate typed the way a phone keyboard leaves it.
  const addVehicle = page.getByRole('link', { name: 'Thêm xe' });
  await expect(addVehicle).toHaveCSS('text-decoration-line', 'none'); // a button, not a text link
  await addVehicle.click();
  await page.getByLabel('Biển số', { exact: true }).fill(plate);
  await page.getByLabel('Dòng xe', { exact: true }).selectOption({ label: modelName });
  // The shared database holds the locations of earlier runs; alone, ours is chosen without asking.
  const location = page.getByLabel('Cơ sở', { exact: true });
  if ((await location.count()) > 0) await location.selectOption({ label: locationName });
  await page.getByLabel('Màu', { exact: true }).selectOption({ label: 'Trắng' });
  await page.getByLabel('Ngày mua', { exact: true }).fill('2026-11-02');
  await page.getByLabel('Số km hiện tại', { exact: true }).fill('1200');
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(page).toHaveURL(/\/fleet$/);
  const card = page.getByRole('region', { name: modelName });
  await expect(card.getByText(plate.toUpperCase())).toBeVisible();

  // A staff account, used on a phone.
  await page.goto('/users/new');
  await page.getByLabel('Tên đăng nhập', { exact: true }).fill(staffUsername);
  await page.getByLabel('Tên hiển thị', { exact: true }).fill('Hà');
  await page.getByLabel('Mật khẩu', { exact: true }).fill(staffPassword);
  await page.getByLabel('Vai trò', { exact: true }).selectOption({ label: 'Nhân viên' });
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(page.getByText(`@${staffUsername}`)).toBeVisible();
  await page.getByRole('button', { name: 'Đăng xuất' }).click();
  await expect(page).toHaveURL(/\/login$/);

  await page.setViewportSize(PHONE_VIEWPORT);
  await page.getByLabel('Tên đăng nhập', { exact: true }).fill(staffUsername);
  await page.getByLabel('Mật khẩu', { exact: true }).fill(staffPassword);
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  // On a phone the fleet sits under "Thêm".
  await page.getByRole('button', { name: 'Thêm', exact: true }).click();
  await page.getByRole('link', { name: 'Xe', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Thêm xe' })).toHaveCount(0);
  await page
    .getByRole('region', { name: modelName })
    .getByRole('link', { name: new RegExp(plate.toUpperCase().replace('.', '\\.')) })
    .click();
  const maintenance = page.getByRole('switch', { name: 'Đang bảo dưỡng' });
  await maintenance.check();
  await expect(maintenance).toBeChecked();
  await page.getByRole('link', { name: 'Về danh sách xe' }).click();
  await expect(
    page
      .getByRole('region', { name: modelName })
      .getByRole('link', { name: new RegExp(plate.toUpperCase().replace('.', '\\.')) }),
  ).toContainText('Đang bảo dưỡng');

  await page.goto('/settings');
  await expect(page.getByText('Bạn không có quyền mở trang này.')).toBeVisible();
});
