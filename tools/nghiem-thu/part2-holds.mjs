// Part 2: staff on a phone and what they may open; customers; holds, the clash warning and the calendar.
import {
  A2,
  DESKTOP,
  PHONE,
  expect,
  newContext,
  run,
  shot,
  shopDay,
  signIn,
  signInOwner,
  STAFF_PASSWORD,
  escapeRegExp,
} from './lib.mjs';

async function pickVehicle(page, label, plate) {
  const select = page.getByLabel(label, { exact: true });
  const value = await select.locator('option', { hasText: plate }).getAttribute('value');
  await select.selectOption(value ?? '');
}

await run(async (browser) => {
  // ---- 01 (end): staff on a phone
  const phone = await newContext(browser, PHONE);
  const staff = await phone.newPage();
  await staff.goto(`${A2}/`);
  await staff.getByLabel('Tên đăng nhập', { exact: true }).fill('lan');
  await staff.getByLabel('Mật khẩu', { exact: true }).fill(STAFF_PASSWORD);
  await shot(staff, '01-06-nhan-vien-dang-nhap');
  await staff.getByRole('button', { name: 'Đăng nhập' }).click();
  await expect(staff.getByRole('heading', { name: 'Hôm nay', level: 1 })).toBeVisible();
  const dock = staff.getByRole('navigation', { name: 'Điều hướng chính' });
  await shot(staff, '01-07-nhan-vien-hom-nay', { highlight: [dock] });
  await dock.getByRole('button', { name: 'Thêm', exact: true }).click();
  await expect(staff.getByRole('list', { name: 'Các mục khác' })).toBeVisible();
  await shot(staff, '01-08-nhan-vien-muc-them');
  await staff.goto(`${A2}/settings`);
  await expect(staff.getByText('Bạn không có quyền mở trang này.')).toBeVisible();
  await shot(staff, '01-09-nhan-vien-khong-co-quyen');
  await phone.close();

  // ---- 04 customers
  const desk = await newContext(browser, DESKTOP);
  const page = await desk.newPage();
  await signInOwner(page, '/customers');
  await expect(page.getByRole('heading', { name: 'Khách', exact: true }).first()).toBeVisible();
  const addCustomer = page.getByRole('link', { name: 'Thêm khách' });
  await shot(page, '04-01-khach-trong', { highlight: [addCustomer] });
  await addCustomer.click();
  await page.getByLabel('Họ tên', { exact: true }).fill('Anna Weber');
  await page.getByLabel('Số điện thoại', { exact: true }).fill('+44 7700 900101');
  await page.getByRole('switch', { name: 'Số này có WhatsApp' }).check();
  await page.getByLabel('Quốc tịch', { exact: true }).selectOption({ label: 'Đức' });
  await page.getByLabel('Giấy tờ', { exact: true }).selectOption({ label: 'Hộ chiếu' });
  await page.getByLabel('Số giấy tờ', { exact: true }).fill('C0000001');
  await page
    .getByLabel('Khách sạn ở Đà Nẵng', { exact: true })
    .fill('Khách sạn Biển Xanh, Sơn Trà');
  await page
    .getByLabel('Người liên hệ khẩn cấp', { exact: true })
    .fill('Tom Weber +44 7700 900199');
  await shot(page, '04-02-them-khach', { highlight: [page.getByRole('button', { name: 'Lưu' })] });
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(page.getByRole('heading', { name: 'Anna Weber', level: 1 })).toBeVisible();
  await page.getByRole('button', { name: 'Khách tự lái' }).click();
  await page
    .getByRole('group', { name: 'Người lái' })
    .getByLabel('Bằng lái', { exact: true })
    .selectOption({ label: 'Bằng hạng A1' });
  await page.getByLabel('Số bằng', { exact: true }).fill('DL0000001');
  await page.getByLabel('Ngày cấp', { exact: true }).fill('2020-05-14');
  await page.waitForTimeout(600);
  await shot(page, '04-03-nguoi-lai', {
    scrollTo: page.getByRole('heading', { name: 'Người lái' }),
    top: true,
  });
  await page.getByRole('button', { name: 'Lưu người lái' }).click();
  await page.waitForTimeout(800);
  await shot(page, '04-04-da-luu-nguoi-lai', {
    scrollTo: page.getByRole('heading', { name: 'Người lái' }),
    top: true,
  });

  // ---- 05 holds and calendar
  await page.goto(`${A2}/holds`);
  await expect(page.getByRole('heading', { name: 'Đơn giữ' })).toBeVisible();
  const holdButton = page.getByRole('link', { name: 'Giữ xe', exact: true });
  await shot(page, '05-01-don-giu-trong', { highlight: [holdButton] });
  await holdButton.click();
  await page.getByRole('searchbox', { name: 'Tìm khách' }).fill('Anna');
  const found = page
    .getByRole('list', { name: 'Khách tìm được' })
    .getByRole('button', { name: /Anna Weber/ });
  await expect(found).toBeVisible();
  await shot(page, '05-02-tim-khach', { highlight: [found] });
  await found.click();
  await pickVehicle(page, 'Xe', '43B1-123.45');
  await page.getByLabel('Giờ nhận', { exact: true }).fill(`${shopDay(1)}T09:00`);
  await page.getByLabel('Giờ trả', { exact: true }).fill(`${shopDay(4)}T09:00`);
  await page.getByRole('switch', { name: 'Giao tận nơi' }).check();
  await page
    .getByLabel('Địa chỉ giao', { exact: true })
    .fill('Khách sạn Biển Xanh, Sơn Trà, Đà Nẵng');
  await page.getByRole('button', { name: 'Tính quãng đường' }).click();
  await expect(page.getByText('Chưa tính được quãng đường. Hãy nhập số km.')).toBeVisible();
  await page.getByLabel('Quãng đường', { exact: true }).fill('3,4');
  await expect(
    page.locator('dt', { hasText: 'Tổng' }).locator('xpath=following-sibling::dd[1]'),
  ).toHaveText('465.000 đ');
  await shot(page, '05-03-giu-xe-anna', { fullPage: true });
  await page.getByRole('button', { name: 'Giữ xe', exact: true }).click();
  await expect(page).toHaveURL(/\/holds$/);
  await shot(page, '05-04-da-giu-anna');

  await page.getByRole('link', { name: 'Giữ xe', exact: true }).click();
  await page.getByRole('button', { name: 'Khách mới' }).click();
  await page.getByLabel('Họ tên', { exact: true }).fill('Ben Carter');
  await page.getByLabel('Số điện thoại', { exact: true }).fill('+44 7700 900102');
  await page.getByRole('button', { name: 'Lưu khách' }).click();
  await expect(page.getByRole('button', { name: 'Đổi khách' })).toBeVisible();
  await pickVehicle(page, 'Xe', '43B1-123.45');
  await page.getByLabel('Giờ nhận', { exact: true }).fill(`${shopDay(2)}T10:00`);
  await page.getByLabel('Giờ trả', { exact: true }).fill(`${shopDay(3)}T10:00`);
  await page.getByRole('button', { name: 'Giữ xe', exact: true }).click();
  const warning = page.getByRole('alert').filter({ hasText: 'Xe đã bận' });
  await expect(warning).toContainText('Anna Weber');
  await shot(page, '05-05-canh-bao-trung', { scrollTo: warning });
  await warning.getByRole('button', { name: 'Sửa lại' }).click();
  await pickVehicle(page, 'Xe', '43B1-678.90');
  await page.getByRole('button', { name: 'Giữ xe', exact: true }).click();
  await expect(page).toHaveURL(/\/holds$/);
  await shot(page, '05-06-hai-don-giu');

  await page.getByRole('link', { name: 'Lịch xe' }).first().click();
  await expect(page.getByRole('heading', { name: 'Lịch xe' })).toBeVisible();
  await page.waitForTimeout(800);
  await shot(page, '05-07-lich-xe', { fullPage: true });
  await page
    .getByRole('link', { name: new RegExp(escapeRegExp('Ben Carter')) })
    .first()
    .click();
  await expect(page.getByRole('heading', { name: 'Ben Carter' })).toBeVisible();
  await page.getByRole('button', { name: 'Hủy đơn', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Hủy đơn giữ này?' });
  await dialog.getByLabel('Lý do hủy', { exact: true }).fill('Khách đổi lịch');
  await shot(page, '05-08-huy-don');
  await dialog.getByRole('button', { name: 'Hủy đơn này' }).click();
  await expect(page).toHaveURL(/\/holds$/);
  await page.getByRole('link', { name: 'Đã hủy' }).click();
  await expect(page.getByRole('link', { name: /Ben Carter/ })).toContainText('Khách đổi lịch');
  await shot(page, '05-09-don-da-huy');
  await desk.close();
});
