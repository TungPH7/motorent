// Part 3: staff turn Anna's hold into a contract on a phone, with photos through a dropped network;
// the owner enters a walk-in (Chloe, no licence) and a rental already overdue (David).
import {
  A2,
  PHOTOS,
  DESKTOP,
  PHONE,
  HOUR_MS,
  MINUTE_MS,
  expect,
  newContext,
  run,
  shot,
  shopInput,
  signInOwner,
  signInStaff,
} from './lib.mjs';

const DAY_MS = 24 * HOUR_MS;
const now = new Date(Math.floor(Date.now() / (10 * MINUTE_MS)) * 10 * MINUTE_MS);

const REQUIRED = [
  ['Các mặt hợp đồng', 'hop-dong.jpg'],
  ['Hộ chiếu hoặc CCCD', 'giay-to.jpg'],
  ['Xe phía trước', 'xe-truoc.jpg'],
  ['Xe phía sau', 'xe-sau.jpg'],
  ['Xe bên trái', 'xe-trai.jpg'],
  ['Xe bên phải', 'xe-phai.jpg'],
  ['Đồng hồ km', 'dong-ho-km.jpg'],
];
const isUpload = (url) => url.pathname === '/api/v1/photos';

async function pickVehicle(page, label, plate) {
  const select = page.getByLabel(label, { exact: true });
  const value = await select.locator('option', { hasText: plate }).getAttribute('value');
  await select.selectOption(value ?? '');
}

async function uploadAll(page, skip = []) {
  for (const [label, file] of REQUIRED) {
    if (skip.includes(label)) continue;
    await page.getByLabel(label, { exact: true }).setInputFiles(`${PHOTOS}/${file}`);
  }
  await expect(page.getByText('Chưa có', { exact: true })).toHaveCount(0, { timeout: 30_000 });
}

/** A walk-in: a new guest typed in on the contract form. */
async function newGuest(page, { name, phone, nationality, passport }) {
  await page.getByRole('button', { name: 'Khách mới' }).click();
  await page.getByLabel('Họ tên', { exact: true }).fill(name);
  await page.getByLabel('Số điện thoại', { exact: true }).fill(phone);
  const nat = page.getByLabel('Quốc tịch', { exact: true });
  if (await nat.count()) await nat.selectOption({ label: nationality });
  await page.getByRole('button', { name: 'Lưu khách' }).click();
  await expect(page.getByRole('button', { name: 'Đổi khách' })).toBeVisible();
  await page.getByLabel('Giấy tờ', { exact: true }).selectOption({ label: 'Hộ chiếu' });
  await page.getByLabel('Số giấy tờ', { exact: true }).fill(passport);
  await page.getByRole('button', { name: 'Lưu giấy tờ' }).click();
  await expect(page.getByRole('button', { name: 'Lưu giấy tờ' })).toHaveCount(0);
}

await run(async (browser) => {
  // ---- 06a Anna: staff on a phone, from the hold
  const phone = await newContext(browser, PHONE);
  const staff = await phone.newPage();
  await signInStaff(staff, '/holds');
  await staff.getByRole('link', { name: /Anna Weber/ }).click();
  const make = staff.getByRole('link', { name: 'Lập hợp đồng' });
  await shot(staff, '06-01-don-giu-lap-hop-dong', { scrollTo: make, highlight: [make] });
  await make.click();
  await expect(staff.getByRole('heading', { name: 'Lập hợp đồng' })).toBeVisible();
  await staff.getByLabel('Số hợp đồng', { exact: true }).fill('T001');
  const annaDriver = staff.getByRole('checkbox', { name: /Anna Weber/ });
  await expect(annaDriver).toBeVisible();
  if (!(await annaDriver.isChecked())) await annaDriver.check();
  await staff.waitForTimeout(500);
  await shot(staff, '06-02-so-hop-dong-ben-thue');
  await staff.getByLabel('Giờ nhận', { exact: true }).fill(shopInput(now));
  await staff
    .getByLabel('Giờ trả dự kiến', { exact: true })
    .fill(shopInput(new Date(now.getTime() + 3 * DAY_MS)));
  const paper = staff.getByLabel('Tiền thuê ghi trên giấy', { exact: true });
  await expect(paper).toHaveValue('450.000');
  await paper.fill('400000');
  await staff.getByLabel('Lý do giảm giá', { exact: true }).fill('Khách quen');
  await shot(staff, '06-03-xe-gio-tien-thue', {
    scrollTo: staff.getByRole('heading', { name: 'Xe và giờ' }),
    top: true,
  });
  await shot(staff, '06-04-tien-thue-giam-gia', {
    scrollTo: staff.getByRole('heading', { name: 'Tiền thuê' }),
    top: true,
  });
  await shot(staff, '06-05-thu-tien-coc', {
    scrollTo: staff.getByRole('heading', { name: 'Thu lúc giao xe' }),
    top: true,
  });
  await staff.getByLabel('Số mũ bảo hiểm', { exact: true }).fill('2');
  await staff.getByRole('slider', { name: 'Mức xăng' }).fill('50');
  await shot(staff, '06-06-bien-ban-giao-xe', {
    scrollTo: staff.getByRole('heading', { name: 'Biên bản giao xe' }),
    top: true,
  });
  await staff.getByRole('button', { name: 'Lưu hợp đồng' }).click();
  await expect(staff).toHaveURL(/\/contracts\/(?!new$)[^/]+$/);
  await expect(staff.getByRole('heading', { name: 'Anna Weber' })).toBeVisible();
  await staff.waitForTimeout(600);
  await shot(staff, '06-07-hop-dong-thieu-anh', {
    scrollTo: staff.getByRole('heading', { name: 'Ảnh bắt buộc' }),
    top: true,
  });

  // One photo through a dropped network: it waits on the phone, then goes by itself.
  await staff.route(isUpload, (route) =>
    route.request().method() === 'POST' ? route.abort() : route.continue(),
  );
  await staff.getByLabel('Đồng hồ km', { exact: true }).setInputFiles(`${PHOTOS}/dong-ho-km.jpg`);
  const waiting = staff.getByRole('status').filter({ hasText: /Còn 1 ảnh chưa gửi/ });
  await expect(waiting).toBeVisible({ timeout: 20_000 });
  await shot(staff, '06-08-anh-cho-gui', {
    scrollTo: staff.getByRole('heading', { name: 'Ảnh bắt buộc' }),
    top: true,
    highlight: [waiting],
  });
  await staff.unroute(isUpload);
  await staff.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect(waiting).toHaveCount(0, { timeout: 30_000 });
  await uploadAll(staff, ['Đồng hồ km']);
  await shot(staff, '06-09-du-anh', {
    scrollTo: staff.getByText('Các mặt hợp đồng', { exact: true }).first(),
    top: true,
  });
  await phone.close();

  // ---- 06b Chloe: a walk-in on the owner's laptop, no licence, Vision for 27 hours
  const desk = await newContext(browser, DESKTOP);
  const page = await desk.newPage();
  await signInOwner(page, '/contracts');
  const newContract = page.getByRole('link', { name: 'Lập hợp đồng' });
  await shot(page, '06-10-danh-sach-hop-dong', { highlight: [newContract] });
  await newContract.click();
  await page.getByLabel('Số hợp đồng', { exact: true }).fill('T002');
  await newGuest(page, {
    name: 'Chloe Martin',
    phone: '+44 7700 900103',
    nationality: 'Pháp',
    passport: 'F0000003',
  });
  await page.getByRole('button', { name: 'Khách tự lái' }).click();
  await page.getByRole('button', { name: 'Lưu người lái' }).click();
  await pickVehicle(page, 'Xe', '43C1-246.80');
  await page.getByLabel('Giờ nhận', { exact: true }).fill(shopInput(now));
  await page
    .getByLabel('Giờ trả dự kiến', { exact: true })
    .fill(shopInput(new Date(now.getTime() + 27 * HOUR_MS)));
  await page.getByLabel('Số km lúc giao', { exact: true }).fill('850');
  const undertaking = page.getByRole('checkbox', {
    name: 'Khách đã ký cam kết tự chịu trách nhiệm',
  });
  await undertaking.check();
  await page.waitForTimeout(500);
  await shot(page, '06-11-khach-vang-lai', { fullPage: true });
  await page.getByRole('button', { name: 'Lưu hợp đồng' }).click();
  await expect(page).toHaveURL(/\/contracts\/(?!new$)[^/]+$/);
  await uploadAll(page);
  await shot(page, '06-12-hop-dong-chloe');

  // ---- 06c David: entered from paper three days late, already 3 hours overdue
  const dueBack = new Date(now.getTime() - 3 * HOUR_MS);
  await page.goto(`${A2}/contracts/new`);
  await page.getByLabel('Số hợp đồng', { exact: true }).fill('T004');
  await newGuest(page, {
    name: 'David Brown',
    phone: '+44 7700 900104',
    nationality: 'Vương quốc Anh',
    passport: 'B0000004',
  });
  await page.getByRole('button', { name: 'Khách tự lái' }).click();
  const driver = page.getByRole('group', { name: 'Người lái' });
  await driver.getByLabel('Bằng lái', { exact: true }).selectOption({ label: 'Bằng hạng A1' });
  await page.getByLabel('Số bằng', { exact: true }).fill('DL0000004');
  await page.getByLabel('Ngày cấp', { exact: true }).fill('2019-08-02');
  await page.getByRole('button', { name: 'Lưu người lái' }).click();
  await pickVehicle(page, 'Xe', '43B1-555.66');
  await page
    .getByLabel('Giờ nhận', { exact: true })
    .fill(shopInput(new Date(dueBack.getTime() - 3 * DAY_MS)));
  await page.getByLabel('Giờ trả dự kiến', { exact: true }).fill(shopInput(dueBack));
  await page.getByLabel('Số mũ bảo hiểm', { exact: true }).fill('1');
  await page.getByRole('button', { name: 'Lưu hợp đồng' }).click();
  await expect(page).toHaveURL(/\/contracts\/(?!new$)[^/]+$/);
  await uploadAll(page);
  await page.goto(`${A2}/contracts`);
  await page.waitForTimeout(600);
  await shot(page, '06-13-hop-dong-dang-thue');
  await desk.close();
});
