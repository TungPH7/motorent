// Part 6: revenue and its CSV, the list of discounts, a traffic fine looked up, the audit log;
// staff cannot open revenue.
import { readFileSync, copyFileSync } from 'node:fs';
import {
  A2,
  OUT,
  DESKTOP,
  PHONE,
  HOUR_MS,
  expect,
  newContext,
  run,
  shot,
  shopInput,
  signInOwner,
  signInStaff,
} from './lib.mjs';

await run(async (browser) => {
  const desk = await newContext(browser, DESKTOP);
  const page = await desk.newPage();
  await signInOwner(page, '/revenue');
  await expect(page.getByRole('table', { name: 'Doanh thu theo kỳ' })).toBeVisible();
  // The total counts up to its value: wait for the last figure.
  await expect(page.getByText('Tổng doanh thu: 1.550.000 đ')).toBeVisible({ timeout: 10_000 });
  // By bike: Anna paid 415.000 + the 300.000 extension before her swap, all on 43B1-123.45.
  await expect(page.getByText('715.000 đ', { exact: true })).toBeVisible();
  // Anna's extension came by transfer, so cash is 300.000 less.
  await expect(page.getByText('1.060.000 đ', { exact: true }).first()).toBeVisible();
  await shot(page, '10-01-doanh-thu', { fullPage: true });

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Xuất CSV khoản thu' }).click();
  const file = await (await download).path();
  copyFileSync(file, `${OUT}/khoan-thu.csv`);
  console.log(
    readFileSync(file, 'utf8')
      .replace(/^\uFEFF/, '')
      .split('\r\n')
      .slice(0, 12)
      .join('\n'),
  );

  const discounts = page.getByRole('heading', { name: 'Giảm giá, phụ thu, trả lại' });
  await shot(page, '10-02-giam-gia', { scrollTo: discounts, top: true });

  // A fine for 43B1-555.66 a day ago: David had it.
  await page.goto(`${A2}/lookup/fine`);
  await page.getByLabel('Biển số', { exact: true }).fill('43b1-555.66');
  await page
    .getByLabel('Thời điểm vi phạm', { exact: true })
    .fill(shopInput(new Date(Date.now() - 24 * HOUR_MS)));
  await page.getByRole('button', { name: 'Tra', exact: true }).click();
  await expect(page.getByText('David Brown', { exact: true })).toBeVisible();
  await page.waitForTimeout(400);
  await shot(page, '10-03-tra-phat-nguoi');

  await page.goto(`${A2}/contracts`);
  await page
    .getByRole('link', { name: /Anna Weber/ })
    .first()
    .click();
  await page.getByRole('link', { name: 'Lịch sử sửa' }).click();
  await expect(page).toHaveURL(/\/audit\?/);
  await page.waitForTimeout(800);
  await shot(page, '10-04-lich-su-hop-dong', { fullPage: true });
  await page.goto(`${A2}/audit`);
  await page.waitForTimeout(800);
  await shot(page, '10-05-nhat-ky');
  await desk.close();

  const phone = await newContext(browser, PHONE);
  const staff = await phone.newPage();
  await signInStaff(staff, '/revenue');
  await expect(staff.getByRole('heading', { name: 'Không có quyền' })).toBeVisible();
  await shot(staff, '10-06-nhan-vien-khong-xem-doanh-thu');
  await phone.close();
});
