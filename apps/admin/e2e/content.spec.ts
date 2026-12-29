import { CSRF_HEADER, CSRF_HEADER_VALUE } from '@motorent/contracts/http';
import type { Page } from '@playwright/test';
import { expect, test } from './support/csp-test';
import { requiredEnv } from './support/env';
import { photoFile, runId, signIn } from './support/rental';

const EDITOR = '.ProseMirror';

/** Files the guide whose editor is open under a topic, which publishing asks for. */
async function fileOpenGuide(page: Page): Promise<void> {
  const id = new URL(page.url()).pathname.split('/').at(-1);
  const response = await page.request.put(`/api/v1/articles/${id}/guide`, {
    headers: { [CSRF_HEADER]: CSRF_HEADER_VALUE },
    data: { topic: 'ROAD_TRIPS', authorName: '' },
  });
  expect(response.ok()).toBe(true);
}

test('owner makes a writer; the writer drafts a guide with a photo and a price; the owner publishes it', async ({
  page,
  context,
  browserName,
}) => {
  const ownerPassword = requiredEnv('E2E_OWNER_PASSWORD');
  // Both browsers share one database that outlives the run: every name is the run's own.
  const run = runId(browserName);
  const writerUsername = `viet-${run}`;
  const writerPassword = `${writerUsername}-password`;
  const modelName = `Vision ${run}`;
  const title = `Thuê xe ở Đà Nẵng ${run}`;
  const description = 'Mẹo đi xe máy ở Đà Nẵng, viết thử cho bài test.';
  const intro = 'Một ngày thuê xe giá';
  const alt = `Xe máy đỏ ${run}`;

  // The owner adds a model (its day price goes into the guide) and the writer's account.
  await page.goto('/fleet/models/new');
  await signIn(page, 'chu', ownerPassword);
  await page.getByLabel('Tên dòng xe', { exact: true }).fill(modelName);
  await page.getByLabel('Dung tích', { exact: true }).fill('110');
  await page.getByLabel('Giá ngày', { exact: true }).fill('130000');
  await page.getByLabel('Giá tuần', { exact: true }).fill('800000');
  await page.getByLabel('Giá tháng', { exact: true }).fill('2200000');
  await page.getByLabel('Giá giờ', { exact: true }).fill('25000');
  await page.getByLabel('Tiền cọc', { exact: true }).fill('1500000');
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(page).toHaveURL(/\/fleet$/);

  await page.goto('/users/new');
  await page.getByLabel('Tên đăng nhập', { exact: true }).fill(writerUsername);
  await page.getByLabel('Tên hiển thị', { exact: true }).fill('Việt');
  await page.getByLabel('Mật khẩu', { exact: true }).fill(writerPassword);
  await page.getByLabel('Vai trò', { exact: true }).selectOption({ label: 'Người viết' });
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(page.getByRole('status')).toContainText('Đã thêm Việt.');
  await page.getByRole('button', { name: 'Đăng xuất' }).click();
  await expect(page).toHaveURL(/\/login$/);

  // The writer lands on the content and sees nothing else of the shop.
  await signIn(page, writerUsername, writerPassword);
  await expect(page).toHaveURL(/\/content$/);
  await expect(page.getByRole('heading', { name: 'Nội dung', level: 1 })).toBeVisible();
  const nav = page.getByRole('navigation', { name: 'Điều hướng chính' });
  await expect(nav.getByRole('link', { name: 'Nội dung' })).toBeVisible();
  for (const hidden of ['Xe', 'Hợp đồng', 'Khách', 'Người dùng', 'Cài đặt']) {
    await expect(nav.getByRole('link', { name: hidden, exact: true })).toHaveCount(0);
  }
  await page.goto('/users');
  await expect(page.getByText('Bạn không có quyền mở trang này.')).toBeVisible();

  // A new guide: the Vietnamese tab first. The address follows the title.
  await page.goto('/content');
  await page.getByRole('link', { name: 'Viết cẩm nang' }).click();
  await page.getByLabel('Tiêu đề', { exact: true }).fill(title);
  const slug = page.getByLabel('Đường dẫn', { exact: true });
  await expect(slug).toHaveValue(/^thue-xe-o-da-nang-/);
  const slugValue = await slug.inputValue();
  await page.getByLabel('Mô tả cho Google', { exact: true }).fill(description);
  const editor = page.locator(EDITOR);
  await editor.click();
  await page.keyboard.type(`${intro} `);
  await page.getByRole('button', { name: 'Lưu nháp' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Đã tạo bài.' })).toBeVisible();
  await expect(page).toHaveURL(/\/content\/(?!new)[^/?]+\?tab=vi$/);

  // A photo of the article (made once, shared by the six tabs) and its alt.
  await editor.click();
  await page.keyboard.press('Control+End');
  await page.getByRole('button', { name: 'Ảnh', exact: true }).click();
  const photos = page.getByRole('dialog', { name: 'Ảnh của bài' });
  await photos.getByLabel('Thêm ảnh', { exact: true }).setInputFiles(await photoFile(page));
  await photos.getByRole('button', { name: 'Chèn ảnh 1' }).click();
  await expect(photos).toBeHidden();
  await page.getByLabel('Mô tả ảnh (bắt buộc khi đăng)').fill(alt);
  await page.getByLabel('Chú thích (không bắt buộc)').fill('Chú thích thử');

  // A number from A2, in the middle of the sentence.
  await editor.getByText(intro).click();
  await page.keyboard.press('End');
  await page.getByRole('button', { name: 'Con số', exact: true }).click();
  const numbers = page.getByRole('dialog', { name: 'Con số từ phần mềm tiệm' });
  await numbers.getByLabel('Loại con số', { exact: true }).selectOption({ label: 'Giá ngày' });
  await numbers.getByLabel('Dòng xe', { exact: true }).selectOption({ label: modelName });
  await expect(numbers).toContainText('130.000 đ');
  await numbers.getByRole('button', { name: 'Chèn con số' }).click();
  await expect(editor).toContainText('130.000 đ');

  await page.getByRole('button', { name: 'Lưu nháp' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Đã lưu nháp' })).toBeVisible();

  // The writer only drafts: no publish button, and a note says who publishes.
  await expect(page.getByText('Chủ tiệm sẽ đăng bài này')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Đăng', exact: true })).toHaveCount(0);

  // "Xem thử" opens the site's draft in a new window, by an address with a signed token.
  const previewRequests: string[] = [];
  context.on('request', (request) => {
    if (request.url().includes('/api/preview?token=')) previewRequests.push(request.url());
  });
  const popupPromise = context.waitForEvent('page');
  await page.getByRole('button', { name: 'Xem thử' }).click();
  const popup = await popupPromise;
  await popup.waitForURL(new RegExp(`/vi/guides/${slugValue}$`), { timeout: 30_000 });
  expect(previewRequests).toHaveLength(1);
  // Next marks its draft-mode cookie Secure (right on the HTTPS of production); WebKit does not send
  // it over the plain http of the local stack, so only the address is checked there.
  if (browserName !== 'webkit') {
    await expect(popup.getByText('Bản nháp', { exact: true })).toBeVisible();
    await expect(popup.getByRole('heading', { level: 1, name: title })).toBeVisible();
    await expect(popup.getByText(/130\.000\s?₫/)).toBeVisible();
    await expect(popup.getByRole('img', { name: alt, exact: true })).toBeVisible();
  }
  await popup.close();

  await page.getByRole('button', { name: 'Đăng xuất' }).click();
  await expect(page).toHaveURL(/\/login$/);

  // The owner opens the guide and puts the Vietnamese tab on the web.
  await signIn(page, 'chu', ownerPassword);
  await expect(page.getByRole('heading', { name: 'Hôm nay', level: 1 })).toBeVisible();
  await page.goto('/content');
  await page.getByRole('link', { name: new RegExp(title) }).click();
  await expect(page.getByLabel('Tiêu đề', { exact: true })).toHaveValue(title);
  await fileOpenGuide(page);
  await page.getByRole('button', { name: 'Đăng', exact: true }).click();
  await expect(
    page.getByRole('status').filter({ hasText: 'Đã đăng Tiếng Việt lên web.' }),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Gỡ khỏi web' })).toBeVisible();
  await page.getByRole('button', { name: 'Phiên bản' }).click();
  await expect(page.getByRole('dialog', { name: 'Phiên bản đã đăng' })).toContainText('Bản 1');
});

/** Each browser writes its own page, so the two never create or save the same article. */
const PAGE_BY_BROWSER: Record<string, string> = { chromium: 'Giới thiệu', webkit: 'Liên hệ' };

test('the owner writes a site page', async ({ page, browserName }) => {
  const pageName = PAGE_BY_BROWSER[browserName];
  if (!pageName) throw new Error(`No page is set aside for ${browserName}.`);
  const run = runId(browserName);
  await page.goto('/content');
  await signIn(page, 'chu', requiredEnv('E2E_OWNER_PASSWORD'));
  await expect(page.getByRole('heading', { name: 'Nội dung', level: 1 })).toBeVisible();

  // The row is "not written" on a fresh stack; with an article (a re-run, or the web's seed) it
  // opens that one, and the edit below makes it ready to publish again either way.
  await page.getByRole('link', { name: new RegExp(`^${pageName}`) }).click();
  await page.getByLabel('Tiêu đề', { exact: true }).fill(`${pageName} của tiệm`);
  await page.getByLabel('Mô tả cho Google', { exact: true }).fill(`Tiệm xe máy ở Đà Nẵng ${run}.`);
  await page.locator(EDITOR).click();
  await page.keyboard.type(`Tiệm mở cửa mỗi ngày ${run}. `);
  await page.getByRole('button', { name: 'Lưu nháp' }).click();
  await expect(page.getByRole('status').filter({ hasText: /Đã (tạo bài|lưu nháp)/ })).toBeVisible();

  await page.getByRole('button', { name: 'Đăng', exact: true }).click();
  await expect(
    page.getByRole('status').filter({ hasText: 'Đã đăng Tiếng Việt lên web.' }),
  ).toBeVisible();

  await page.goto('/content');
  await expect(page.getByRole('link', { name: new RegExp(`^${pageName}`) })).toContainText(
    'Đã đăng',
  );
});

/**
 * Puts the caret at the end of the first paragraph. The middle of the editor is a block once one is
 * in (its title field, its buttons), and selecting a block makes the next insert replace it.
 */
async function endOfFirstParagraph(page: Page) {
  await page.locator(EDITOR).locator('p').first().click();
  await page.keyboard.press('End');
}

test('the owner writes a guide with a video, a map and chat buttons', async ({
  page,
  browserName,
}) => {
  const run = runId(browserName);
  const title = `Cẩm nang có video ${run}`;
  const videoTitle = `Đường đèo Hải Vân ${run}`;
  const placeName = `Cầu Rồng ${run}`;
  await page.goto('/content');
  await signIn(page, 'chu', requiredEnv('E2E_OWNER_PASSWORD'));
  await page.getByRole('link', { name: 'Viết cẩm nang' }).click();
  await page.getByLabel('Tiêu đề', { exact: true }).fill(title);
  await page
    .getByLabel('Mô tả cho Google', { exact: true })
    .fill('Cẩm nang thử có video và bản đồ.');
  const editor = page.locator(EDITOR);
  await editor.click();
  await page.keyboard.type('Đi xem cầu. ');
  await page.getByRole('button', { name: 'Lưu nháp' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Đã tạo bài.' })).toBeVisible();

  await endOfFirstParagraph(page);
  await page.getByRole('button', { name: 'Video', exact: true }).click();
  const video = page.getByRole('dialog', { name: 'Video' });
  await video.getByLabel('Link YouTube', { exact: true }).fill('https://youtu.be/dQw4w9WgXcQ');
  await video.getByLabel('Tiêu đề video', { exact: true }).fill(videoTitle);
  await video.getByRole('button', { name: 'Chèn video' }).click();
  await expect(video).toBeHidden();
  await expect(page.getByLabel('Tiêu đề video', { exact: true })).toHaveValue(videoTitle);

  await endOfFirstParagraph(page);
  await page.getByRole('button', { name: 'Bản đồ', exact: true }).click();
  const map = page.getByRole('dialog', { name: 'Bản đồ' });
  await map.getByLabel('Tọa độ hoặc link Google Maps', { exact: true }).fill('16.0611, 108.2277');
  await map.getByLabel('Tên địa điểm', { exact: true }).fill(placeName);
  await map.getByRole('button', { name: 'Chèn bản đồ' }).click();
  await expect(map).toBeHidden();
  await expect(page.getByLabel('Tên địa điểm', { exact: true })).toHaveValue(placeName);

  await endOfFirstParagraph(page);
  await page.getByRole('button', { name: 'Nút chat', exact: true }).click();
  await expect(page.getByText('Nút chat: WhatsApp và app của ngôn ngữ này')).toBeVisible();
  await expect(page.getByLabel('Tiêu đề video', { exact: true })).toHaveValue(videoTitle);

  await page.getByRole('button', { name: 'Lưu nháp' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Đã lưu nháp' })).toBeVisible();
  await fileOpenGuide(page);
  await page.getByRole('button', { name: 'Đăng', exact: true }).click();
  await expect(
    page.getByRole('status').filter({ hasText: 'Đã đăng Tiếng Việt lên web.' }),
  ).toBeVisible();
  await expect(page.getByText(/· Đã đăng/)).toBeVisible();
});
