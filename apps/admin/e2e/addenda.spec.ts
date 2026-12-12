import { expect, test } from './support/csp-test';
import { requiredEnv } from './support/env';
import {
  addBike,
  addStaff,
  addVehicle,
  escapeRegExp,
  makeContract,
  PHONE_VIEWPORT,
  photoFile,
  runId,
  shopDay,
  signIn,
} from './support/rental';

/** The photos a swap needs of each bike, as the checklist rows name them. */
const BIKE_PHOTOS = ['Xe phía trước', 'Xe phía sau', 'Xe bên trái', 'Xe bên phải', 'Đồng hồ km'];

test('staff on a phone extend a rental, swap its bike with photos of both, and see both bars', async ({
  page,
  browserName,
}) => {
  // The whole after-handover flow in one test: setup, a contract, two addenda, ten photos.
  test.slow();
  const run = runId(browserName);
  const guest = `Ezra ${run}`;
  const series = browserName === 'webkit' ? '43n1' : '43p1';

  await page.goto('/contracts');
  await signIn(page, 'chu', requiredEnv('E2E_OWNER_PASSWORD'));
  await expect(page.getByRole('heading', { name: 'Hợp đồng', exact: true })).toBeVisible();
  const bike = await addBike(page, run, series);
  const second = await addVehicle(page, { ...bike, series });
  const staff = await addStaff(page, run);
  await page.getByRole('button', { name: 'Đăng xuất' }).click();
  await page.setViewportSize(PHONE_VIEWPORT);
  await signIn(page, staff.username, staff.password);
  await expect(page.getByRole('navigation', { name: 'Điều hướng chính' })).toBeVisible();

  await makeContract(page, {
    guest,
    phone: '+44 7700 900105',
    paperNumber: `X-${run}`,
    plate: bike.plate,
    pickupAt: `${shopDay(-1)}T09:00`,
    returnAt: `${shopDay(2)}T09:00`,
  });

  // Two more days: the listed extra is two days of the model's price, taken now.
  await page.getByRole('link', { name: 'Gia hạn', exact: true }).click();
  await page.getByLabel('Giờ trả mới', { exact: true }).fill(`${shopDay(4)}T09:00`);
  await expect(page.getByText('Giá niêm yết thêm: 300.000 đ')).toBeVisible();
  await expect(page.getByLabel('Thu ngay', { exact: true })).toHaveValue('300.000');
  await page.getByRole('button', { name: 'Lưu phụ lục gia hạn' }).click();
  await expect(page).toHaveURL(/\/contracts\/[^/]+$/);
  await expect(page.getByText(/Tiền thêm: niêm yết 300\.000 đ/)).toBeVisible();

  // The bike breaks down: the second bike goes out, the first to maintenance.
  await page.getByRole('link', { name: 'Đổi xe', exact: true }).click();
  const bikes = page.getByLabel('Xe mới', { exact: true });
  const value = await bikes.locator('option', { hasText: second }).getAttribute('value');
  await bikes.selectOption(value ?? '');
  await page.getByLabel('Số km xe cũ', { exact: true }).fill('1300');
  await page.getByLabel('Lý do đổi xe', { exact: true }).fill('Xe chết máy');
  // The guest rides without a licence: the new bike needs the signed undertaking too.
  await page.getByRole('checkbox', { name: 'Khách đã ký cam kết tự chịu trách nhiệm' }).check();
  await page.getByRole('button', { name: 'Lưu phụ lục đổi xe' }).click();
  await expect(page).toHaveURL(/\/contracts\/[^/]+$/);

  const photo = await photoFile(page);
  for (const side of ['Ảnh xe nhận về', 'Ảnh xe giao mới']) {
    const list = page.getByRole('list', { name: side });
    for (const label of BIKE_PHOTOS) {
      await list.getByLabel(label, { exact: true }).setInputFiles(photo);
    }
    await expect(list.getByText('Chưa có', { exact: true })).toHaveCount(0);
  }

  // Each bike carries its own part of the rental on this week's calendar.
  await page.goto('/calendar');
  const bars = page.getByRole('link', { name: new RegExp(escapeRegExp(guest)) });
  await expect(bars).toHaveCount(2);
  for (const plate of [bike.plate, second]) {
    const lane = page.getByRole('group', { name: new RegExp(escapeRegExp(plate), 'i') });
    await expect(lane.getByRole('link', { name: new RegExp(escapeRegExp(guest)) })).toHaveCount(1);
  }
});
