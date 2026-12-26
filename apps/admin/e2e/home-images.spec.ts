import type { Page } from '@playwright/test';
import { expect, test } from './support/csp-test';
import { requiredEnv } from './support/env';
import { runId, signIn } from './support/rental';

const WIDE_SIZE = { width: 2400, height: 1350 };
const TALL_SIZE = { width: 1200, height: 1500 };
const ISLAND_SIZE = { width: 1600, height: 1200 };

/**
 * A synthetic picture drawn on a canvas in the page (a sky, a cloud and an island), so no image
 * file is committed.
 */
async function drawn(page: Page, size: { width: number; height: number }): Promise<Buffer> {
  const base64 = await page.evaluate(({ width, height }) => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (context) {
      const oval = (x: number, y: number, rx: number, ry: number, colour: string) => {
        context.beginPath();
        context.ellipse(x * width, y * height, rx * width, ry * height, 0, 0, 2 * Math.PI);
        context.fillStyle = colour;
        context.fill();
      };
      context.fillStyle = '#8ec9f0';
      context.fillRect(0, 0, width, height);
      oval(0.3, 0.25, 0.18, 0.08, '#ffffff');
      oval(0.5, 0.85, 0.42, 0.1, '#3f7d4a');
    }
    return canvas.toDataURL('image/jpeg', 0.8).split(',')[1] ?? '';
  }, size);
  return Buffer.from(base64, 'base64');
}

const jpeg = (name: string, buffer: Buffer) => ({ name, mimeType: 'image/jpeg', buffer });

/**
 * The hero is the shop's own and both browsers share one database: each browser owns one of the
 * two images, so one never takes off what the other is looking at.
 */
const HERO_BY_BROWSER: Record<
  string,
  { block: string; image: string; size: { width: number; height: number } }
> = {
  chromium: {
    block: 'Ảnh hero cho máy tính',
    image: 'Ảnh hero cho máy tính đang dùng',
    size: WIDE_SIZE,
  },
  webkit: {
    block: 'Ảnh hero cho điện thoại',
    image: 'Ảnh hero cho điện thoại đang dùng',
    size: TALL_SIZE,
  },
};

test('the owner sets a hero image of the home page and takes it off', async ({
  page,
  browserName,
}) => {
  const mine = HERO_BY_BROWSER[browserName];
  if (!mine) throw new Error(`No hero image is set aside for ${browserName}.`);
  await page.goto('/settings');
  await signIn(page, 'chu', requiredEnv('E2E_OWNER_PASSWORD'));
  await page.getByRole('link', { name: /^Trang chủ/ }).click();
  await expect(page).toHaveURL(/\/settings\/home$/);

  const block = page.getByRole('region', { name: mine.block, exact: true });
  await block
    .getByLabel('Tải ảnh', { exact: true })
    .setInputFiles(jpeg('hero.jpg', await drawn(page, mine.size)));
  const preview = block.getByRole('img', { name: mine.image });
  await expect(preview).toBeVisible();
  // It reached the public bucket and A2's CSP lets it load.
  await expect
    .poll(() => preview.evaluate((image: HTMLImageElement) => image.naturalWidth))
    .toBeGreaterThan(0);

  await block.getByRole('button', { name: 'Gỡ ảnh' }).click();
  await expect(page.getByText('Đã gỡ ảnh.', { exact: true })).toBeVisible();
  await expect(preview).toHaveCount(0);
});

test("the owner names a model's island and uploads its picture", async ({ page, browserName }) => {
  const modelName = `Đảo ${runId(browserName)}`;
  await page.goto('/fleet/models/new');
  await signIn(page, 'chu', requiredEnv('E2E_OWNER_PASSWORD'));
  await page.getByLabel('Tên dòng xe', { exact: true }).fill(modelName);
  await page.getByLabel('Dung tích', { exact: true }).fill('125');
  await page.getByLabel('Giá ngày', { exact: true }).fill('150000');
  await page.getByLabel('Giá tuần', { exact: true }).fill('900000');
  await page.getByLabel('Giá tháng', { exact: true }).fill('2500000');
  await page.getByLabel('Giá giờ', { exact: true }).fill('30000');
  await page.getByLabel('Tiền cọc', { exact: true }).fill('2000000');
  await page.getByLabel('Địa danh của đảo', { exact: true }).selectOption({ label: 'Cầu Rồng' });
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(page).toHaveURL(/\/fleet$/);

  await page.getByRole('link', { name: modelName, exact: true }).click();
  await expect(page.getByLabel('Địa danh của đảo', { exact: true })).toHaveValue('DRAGON_BRIDGE');
  await page
    .getByLabel('Tải ảnh đảo', { exact: true })
    .setInputFiles(jpeg('island.jpg', await drawn(page, ISLAND_SIZE)));
  const island = page.getByRole('img', { name: `Ảnh đảo của ${modelName}` });
  await expect(island).toBeVisible();
  await expect
    .poll(() => island.evaluate((image: HTMLImageElement) => image.naturalWidth))
    .toBeGreaterThan(0);
  await expect(page.getByTestId('island-bike-frame')).toBeVisible();
});
