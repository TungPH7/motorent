import { expect, test } from './support/csp-test';
import { requiredEnv } from './support/env';

const PHONE_VIEWPORT = { width: 375, height: 812 };

test('owner creates a staff account; staff cannot see accounts', async ({ page, browserName }) => {
  const ownerPassword = requiredEnv('E2E_OWNER_PASSWORD');
  // Both browsers share one database that outlives the run, so each run makes its own staff account.
  const staffUsername = `lan-${browserName}-${Date.now().toString(36)}`;
  const staffPassword = `${staffUsername}-password`;

  await page.goto('/users');
  await expect(page).toHaveURL(/\/login\?next=%2Fusers$/);
  await page.getByLabel('Tên đăng nhập', { exact: true }).fill('Chu ');
  await page.getByLabel('Mật khẩu', { exact: true }).fill(ownerPassword);
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await expect(page).toHaveURL(/\/users$/);

  await page.reload(); // deep link survives a reload (SPA fallback)
  await expect(page.getByRole('heading', { name: 'Người dùng' })).toBeVisible();

  await page.getByRole('link', { name: 'Thêm tài khoản' }).click();
  await page.getByLabel('Tên đăng nhập', { exact: true }).fill(staffUsername);
  await page.getByLabel('Tên hiển thị', { exact: true }).fill('Lan');
  await page.getByLabel('Mật khẩu', { exact: true }).fill(staffPassword);
  await page.getByLabel('Vai trò', { exact: true }).selectOption({ label: 'Nhân viên' });
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(page.getByRole('status')).toContainText('Đã thêm Lan.');
  await expect(page).toHaveURL(/\/users$/);
  await expect(page.getByText(`@${staffUsername}`)).toBeVisible();

  await page.getByRole('button', { name: 'Đăng xuất' }).click();
  await expect(page).toHaveURL(/\/login$/);

  await page.setViewportSize(PHONE_VIEWPORT);
  // Typed the way a phone keyboard does it: capitalised, with a trailing space.
  await page.getByLabel('Tên đăng nhập', { exact: true }).fill(`L${staffUsername.slice(1)} `);
  await page.getByLabel('Mật khẩu', { exact: true }).fill(staffPassword);
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await expect(page.getByRole('heading', { name: 'Hôm nay', level: 1 })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Người dùng' })).toHaveCount(0);

  await page.goto('/users');
  await expect(page.getByText('Bạn không có quyền mở trang này.')).toBeVisible();
});

test('admin pages carry noindex and the CSP', async ({ request }) => {
  const res = await request.get('/');
  expect(res.headers()['x-robots-tag']).toBe('noindex, nofollow');
  expect(res.headers()['content-security-policy']).toContain("frame-ancestors 'none'");

  const robots = await request.get('/robots.txt');
  expect(await robots.text()).toContain('Disallow: /');
});

test("a writer's token works until the owner revokes it", async ({
  page,
  request,
  browserName,
}) => {
  const ownerPassword = requiredEnv('E2E_OWNER_PASSWORD');
  // The database outlives the run, so each run (and browser) makes its own writer and token.
  const run = `${browserName}-${Date.now().toString(36)}`;
  const writerUsername = `viet-${run}`;
  const tokenName = `e2e-${run}`;

  await page.goto('/users');
  await page.getByLabel('Tên đăng nhập', { exact: true }).fill('Chu ');
  await page.getByLabel('Mật khẩu', { exact: true }).fill(ownerPassword);
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await expect(page).toHaveURL(/\/users$/);

  await page.getByRole('link', { name: 'Thêm tài khoản' }).click();
  await page.getByLabel('Tên đăng nhập', { exact: true }).fill(writerUsername);
  await page.getByLabel('Tên hiển thị', { exact: true }).fill('Người viết thử');
  await page.getByLabel('Mật khẩu', { exact: true }).fill(`${writerUsername}-password`);
  await page.getByLabel('Vai trò', { exact: true }).selectOption({ label: 'Người viết' });
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(page).toHaveURL(/\/users$/);

  await page.getByRole('link', { name: new RegExp(`@${writerUsername}`) }).click();
  await expect(page.getByRole('heading', { name: 'Token cho agent viết bài' })).toBeVisible();
  await page.getByRole('button', { name: 'Tạo token' }).click();
  await page.getByLabel('Tên', { exact: true }).fill(tokenName);
  await page.getByRole('dialog').getByRole('button', { name: 'Tạo token' }).click();

  const secretBox = page.getByRole('dialog').locator('code');
  await expect(secretBox).toHaveText(/^mrw_/);
  const token = (await secretBox.innerText()).trim();
  await page.getByRole('dialog').getByRole('button', { name: 'Đóng' }).click();

  // `request` carries no cookies, so only the bearer token can sign this call in.
  const headers = { Authorization: `Bearer ${token}` };
  const before = await request.get('/api/v1/auth/me', { headers });
  expect(before.status()).toBe(200);
  expect(await before.json()).toMatchObject({ username: writerUsername, role: 'WRITER' });

  await page.getByRole('button', { name: `Thu hồi ${tokenName}` }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Thu hồi', exact: true }).click();
  await expect(page.getByText('Đã thu hồi', { exact: true })).toBeVisible();

  const after = await request.get('/api/v1/auth/me', { headers });
  expect(after.status()).toBe(401);
});
