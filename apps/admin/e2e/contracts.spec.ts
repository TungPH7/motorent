import type { Page } from '@playwright/test';
import { expect, test } from './support/csp-test';
import { requiredEnv } from './support/env';
import {
  addBike,
  addGuest,
  addStaff,
  chooseVehicle,
  escapeRegExp,
  PHONE_VIEWPORT,
  photoFile,
  runId,
  shopDay,
  signIn,
} from './support/rental';

/** The photos a contract needs, as their rows on the contract page name them. */
const REQUIRED_PHOTOS = [
  'Các mặt hợp đồng',
  'Hộ chiếu hoặc CCCD',
  'Xe phía trước',
  'Xe phía sau',
  'Xe bên trái',
  'Xe bên phải',
  'Đồng hồ km',
];
const UPLOAD_PATH = '/api/v1/photos';
/** The upload endpoint; one function, so `unroute` finds the route `route` set. */
const isUpload = (url: URL) => url.pathname === UPLOAD_PATH;
const WAITING = /Còn 1 ảnh chưa gửi/;

const photoInput = (page: Page, label: string) => page.getByLabel(label, { exact: true });

test('staff on a phone turn a hold into a contract and send its photos through a dropped network', async ({
  page,
  browserName,
}) => {
  // A hold, a contract and eight photos through a dropped network: it ran at 28–30 s of the 30.
  test.slow();
  const run = runId(browserName);
  const guest = `Dana ${run}`;

  await page.goto('/holds');
  await signIn(page, 'chu', requiredEnv('E2E_OWNER_PASSWORD'));
  await expect(page.getByRole('heading', { name: 'Đơn giữ' })).toBeVisible();
  const { modelName } = await addBike(page, run, browserName === 'webkit' ? '43k1' : '43h1');
  const staff = await addStaff(page, run);
  await page.getByRole('button', { name: 'Đăng xuất' }).click();
  await page.setViewportSize(PHONE_VIEWPORT);
  await signIn(page, staff.username, staff.password);
  const dock = page.getByRole('navigation', { name: 'Điều hướng chính' });
  await expect(dock).toBeVisible();

  await page.goto('/holds/new');
  await addGuest(page, guest, '+44 7700 900104');
  await chooseVehicle(page, modelName);
  await page.getByLabel('Giờ nhận', { exact: true }).fill(`${shopDay(1)}T09:00`);
  await page.getByLabel('Giờ trả', { exact: true }).fill(`${shopDay(4)}T09:00`);
  await page.getByRole('button', { name: 'Giữ xe', exact: true }).click();
  await expect(page).toHaveURL(/\/holds$/);
  await page.getByRole('link', { name: new RegExp(escapeRegExp(guest)) }).click();
  await page.getByRole('link', { name: 'Lập hợp đồng' }).click();
  await expect(page.getByRole('heading', { name: 'Lập hợp đồng' })).toBeVisible();

  await page.getByLabel('Số hợp đồng', { exact: true }).fill(`P-${run}`);
  // A guest held by name and phone shows the passport on the spot.
  await page.getByLabel('Giấy tờ', { exact: true }).selectOption({ label: 'Hộ chiếu' });
  await page.getByLabel('Số giấy tờ', { exact: true }).fill(`E${Date.now()}`);
  await page.getByRole('button', { name: 'Lưu giấy tờ' }).click();
  await expect(page.getByRole('button', { name: 'Lưu giấy tờ' })).toHaveCount(0);
  // The guest rides without a licence: added here, picked, and the undertaking asked.
  await page.getByRole('button', { name: 'Khách tự lái' }).click();
  await page.getByRole('button', { name: 'Lưu người lái' }).click();
  await expect(page.getByRole('checkbox', { name: new RegExp(escapeRegExp(guest)) })).toBeChecked();
  await page.getByRole('checkbox', { name: 'Khách đã ký cam kết tự chịu trách nhiệm' }).check();

  const paper = page.getByLabel('Tiền thuê ghi trên giấy', { exact: true });
  await expect(paper).toHaveValue('450.000');
  await paper.fill('400000');
  await page.getByLabel('Lý do giảm giá', { exact: true }).fill('Khách quen');
  await expect(page.getByLabel('Tiền cọc', { exact: true })).toHaveValue('2.000.000');
  await expect(page.getByLabel('Số km lúc giao', { exact: true })).toHaveValue('1.200');
  await page.getByLabel('Số mũ bảo hiểm', { exact: true }).fill('2');
  await page.getByRole('slider', { name: 'Mức xăng' }).fill('50');
  await page.getByRole('button', { name: 'Lưu hợp đồng' }).click();
  await expect(page).toHaveURL(/\/contracts\/[^/]+$/);
  await expect(page.getByRole('heading', { name: guest })).toBeVisible();
  await expect(page.getByText('Giảm 50.000 đ tiền thuê')).toBeVisible();

  // The network drops while the odometer photo is sent: it waits on the phone, page reload too.
  const photo = await photoFile(page);
  await page.route(isUpload, (route) =>
    route.request().method() === 'POST' ? route.abort() : route.continue(),
  );
  await photoInput(page, 'Đồng hồ km').setInputFiles(photo);
  await expect(page.getByRole('status').filter({ hasText: WAITING })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('status').filter({ hasText: WAITING })).toBeVisible();
  await page.unroute(isUpload);
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect(page.getByRole('status').filter({ hasText: WAITING })).toHaveCount(0);

  for (const label of REQUIRED_PHOTOS.filter((item) => item !== 'Đồng hồ km')) {
    await photoInput(page, label).setInputFiles(photo);
  }
  await expect(page.getByText('Chưa có', { exact: true })).toHaveCount(0);
  // A private photo opens by a signed link to the bucket, allowed by the CSP.
  await page.getByRole('button', { name: 'Mở ảnh 1' }).first().click();
  const viewer = page.getByRole('dialog', { name: 'Các mặt hợp đồng' });
  await expect(viewer.getByRole('img', { name: 'Các mặt hợp đồng' })).toBeVisible();
  await viewer.getByRole('button', { name: 'Đóng' }).click();

  // On the calendar the rental is a solid bar; its hold is gone from the open holds.
  await dock.getByRole('link', { name: 'Lịch xe', exact: true }).click();
  const lane = page.getByRole('group', { name: new RegExp(escapeRegExp(modelName)) });
  const bars = lane.getByRole('link', { name: new RegExp(escapeRegExp(guest)) });
  await expect(bars).toHaveCount(1);
  await expect(bars).toHaveAttribute('data-kind', 'CONTRACT');
  await dock.getByRole('link', { name: 'Đơn giữ', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Đơn giữ' })).toBeVisible();
  await expect(page.getByRole('link', { name: new RegExp(escapeRegExp(guest)) })).toHaveCount(0);

  await dock.getByRole('button', { name: 'Thêm', exact: true }).click();
  await page
    .getByRole('list', { name: 'Các mục khác' })
    .getByRole('link', { name: 'Hợp đồng', exact: true })
    .click();
  const listed = page.getByRole('link', { name: new RegExp(escapeRegExp(guest)) });
  await expect(listed).toContainText(`P-${run}`);
  await expect(listed).not.toContainText('Thiếu ảnh');
});

test('owner adds a photo of a bike model for the site', async ({ page, browserName }) => {
  const run = runId(browserName);
  await page.goto('/fleet');
  await signIn(page, 'chu', requiredEnv('E2E_OWNER_PASSWORD'));
  await expect(page.getByRole('heading', { name: 'Xe', exact: true })).toBeVisible();
  const { modelName, modelPath } = await addBike(
    page,
    run,
    browserName === 'webkit' ? '43m1' : '43l1',
  );
  await page.goto(modelPath);
  await page.getByLabel('Thêm ảnh', { exact: true }).setInputFiles(await photoFile(page));
  await expect(page.getByRole('img', { name: `${modelName}, ảnh 1` })).toBeVisible();
  await expect(page.getByText('Ảnh bìa', { exact: true })).toBeVisible();
});
