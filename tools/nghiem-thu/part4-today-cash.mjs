// Part 4: the owner's Today page and its alerts; staff close the drawer short; the owner confirms.
import {
  A2,
  DESKTOP,
  PHONE,
  expect,
  newContext,
  run,
  shot,
  signInOwner,
  signInStaff,
} from './lib.mjs';

const vnd = (text) => Number((text ?? '').replace(/\D/g, ''));

await run(async (browser) => {
  // Staff count the drawer 10.000 đ short.
  const phone = await newContext(browser, PHONE);
  const staff = await phone.newPage();
  await signInStaff(staff, '/');
  await staff.waitForTimeout(800);
  await shot(staff, '07-01-nhan-vien-hom-nay', { fullPage: true });
  await staff.goto(`${A2}/cash`);
  const drawer = staff.getByRole('region', { name: 'Két của tôi' });
  await expect(drawer).toBeVisible();
  const expected = vnd(
    await drawer
      .getByText('Số dự kiến trong két')
      .locator('xpath=following-sibling::dd[1]')
      .textContent(),
  );
  console.log('expected in drawer', expected);
  await staff.getByLabel('Số tiền mặt đếm được', { exact: true }).fill(String(expected - 10_000));
  await staff.getByLabel('Ghi chú', { exact: true }).fill('Thiếu 10k, đã báo chủ tiệm');
  await shot(staff, '07-02-dem-tien', { fullPage: true });
  await staff.getByRole('button', { name: 'Chốt tiền' }).click();
  await expect(staff.getByText('Đã chốt tiền.')).toBeVisible();
  await shot(staff, '07-03-da-chot-tien', {
    scrollTo: staff.getByRole('region', { name: 'Các lần chốt' }),
  });
  await phone.close();

  // The owner reads Today.
  const desk = await newContext(browser, DESKTOP);
  const page = await desk.newPage();
  await signInOwner(page, '/');
  await expect(page.getByRole('heading', { name: 'Hôm nay', level: 1 })).toBeVisible();
  await page.waitForTimeout(1000);
  await shot(page, '07-04-chu-tiem-hom-nay', { fullPage: true });

  const alerts = page.getByRole('region', { name: 'Cần xử lý' });
  const km = alerts.getByRole('listitem').filter({ hasText: 'T002' });
  await km.getByRole('button', { name: 'Đã xem' }).click();
  await page
    .getByRole('dialog')
    .getByLabel('Ghi chú', { exact: true })
    .fill('Giấy ghi đúng, A2 ghi thiếu lúc nhập xe');
  await shot(page, '07-05-da-xem-canh-bao');
  await page.getByRole('dialog').getByRole('button', { name: 'Lưu' }).click();
  await expect(km).toHaveCount(0);

  const closing = alerts.getByRole('listitem').filter({ hasText: 'Lan đã chốt' });
  await closing.getByRole('link', { name: 'Mở' }).click();
  await expect(page).toHaveURL(/\/cash$/);
  await page.waitForTimeout(600);
  const row = page
    .getByRole('listitem')
    .filter({ hasText: 'Lan' })
    .filter({ has: page.getByRole('button', { name: 'Đã nhận tiền' }) });
  await shot(page, '07-06-chu-tiem-xac-nhan', {
    fullPage: true,
    highlight: [row.getByRole('button', { name: 'Đã nhận tiền' })],
  });
  await row.getByRole('button', { name: 'Đã nhận tiền' }).click();
  await expect(page.getByText('Đã xác nhận').first()).toBeVisible();
  await shot(page, '07-07-da-xac-nhan', { fullPage: true });
  await desk.close();
});
