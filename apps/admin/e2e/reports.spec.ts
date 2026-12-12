import { readFile } from 'node:fs/promises';
import { expect, test } from './support/csp-test';
import { requiredEnv } from './support/env';
import {
  addBike,
  addStaff,
  escapeRegExp,
  makeContract,
  runId,
  shopInput,
  signIn,
} from './support/rental';

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;

test("the owner reads today's revenue, exports it, looks up a fine and reads the log", async ({
  page,
  browserName,
}) => {
  test.slow();
  const run = runId(browserName);
  const guest = `Kai ${run}`;
  const paperNumber = `B-${run}`;
  const now = new Date();

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await signIn(page, 'chu', requiredEnv('E2E_OWNER_PASSWORD'));
  await expect(page.getByRole('heading', { name: 'Hôm nay', level: 1 })).toBeVisible();
  const bike = await addBike(page, run, browserName === 'webkit' ? '43b3' : '43b4');
  await makeContract(page, {
    guest,
    phone: '+44 7700 900108',
    paperNumber,
    plate: bike.plate,
    pickupAt: shopInput(new Date(now.getTime() - HOUR_MS)),
    returnAt: shopInput(new Date(now.getTime() + 2 * DAY_MS)),
  });
  const contractUrl = page.url();

  await page.goto('/revenue');
  await expect(page.getByRole('table', { name: 'Doanh thu theo kỳ' })).toBeVisible();
  await expect(page.getByText(/Tổng doanh thu: .*đ/)).toBeVisible();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Xuất CSV khoản thu' }).click();
  const csv = (await readFile(await (await download).path(), 'utf8')).replace(/^\uFEFF/, '');
  const [header, ...rows] = csv.split('\r\n');
  expect(header).toContain('Số hợp đồng');
  expect(rows.some((row) => row.includes(paperNumber) && row.includes(guest))).toBe(true);

  await page.goto('/lookup/fine');
  await page.getByLabel('Biển số', { exact: true }).fill(bike.plate.toLowerCase());
  await page.getByLabel('Thời điểm vi phạm', { exact: true }).fill(shopInput(now));
  await page.getByRole('button', { name: 'Tra', exact: true }).click();
  await expect(page.getByText(guest, { exact: true })).toBeVisible();

  await page.goto(contractUrl);
  await page.getByRole('link', { name: 'Lịch sử sửa' }).click();
  await expect(page).toHaveURL(/\/audit\?entityType=Contract&entityId=/);
  await expect(
    page
      .getByRole('listitem')
      .filter({ hasText: new RegExp(escapeRegExp(paperNumber)) })
      .filter({ hasText: 'Lập hợp đồng' }),
  ).toBeVisible();

  const staff = await addStaff(page, run);
  await page.getByRole('button', { name: 'Đăng xuất' }).click();
  await signIn(page, staff.username, staff.password);
  await expect(page.getByRole('heading', { name: 'Hôm nay', level: 1 })).toBeVisible();
  await page.goto('/revenue');
  await expect(page.getByRole('heading', { name: 'Không có quyền' })).toBeVisible();
});
