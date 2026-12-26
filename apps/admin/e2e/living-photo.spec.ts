import { randomUUID } from 'node:crypto';
import type { Page } from '@playwright/test';
import { CSRF_HEADER, CSRF_HEADER_VALUE } from '@motorent/contracts/http';
import { expect, test } from './support/csp-test';
import { requiredEnv } from './support/env';
import { runId, signIn } from './support/rental';

/** A 4:3 model photo, and its depth map at the long edge the maker makes (1024 px). */
const PHOTO_SIZE = { width: 1600, height: 1200 };
const MAP_SIZE = { width: 1024, height: 768 };
const WRITE_HEADERS = { [CSRF_HEADER]: CSRF_HEADER_VALUE };

/**
 * Bytes drawn on a canvas in the page: the photo is a red bike-like ellipse on white; the map is
 * near (bright red channel) in the middle, with the same ellipse as its alpha (the bike mask).
 */
async function drawn(
  page: Page,
  type: 'image/jpeg' | 'image/png',
  size: { width: number; height: number },
): Promise<Buffer> {
  const base64 = await page.evaluate(
    ({ type, width, height }) => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d');
      if (context) {
        const bike = () => {
          context.beginPath();
          context.ellipse(width / 2, height / 2, width / 3, height / 4, 0, 0, 2 * Math.PI);
        };
        if (type === 'image/jpeg') {
          context.fillStyle = '#ffffff';
          context.fillRect(0, 0, width, height);
          bike();
          context.fillStyle = '#c0111f';
          context.fill();
        } else {
          const depth = context.createRadialGradient(
            width / 2,
            height / 2,
            0,
            width / 2,
            height / 2,
            width / 3,
          );
          depth.addColorStop(0, '#ffffff');
          depth.addColorStop(1, '#404040');
          bike();
          context.fillStyle = depth;
          context.fill();
        }
      }
      return canvas.toDataURL(type).split(',')[1] ?? '';
    },
    { type, ...size },
  );
  return Buffer.from(base64, 'base64');
}

test('the owner sees which model photo has a living photo and previews it', async ({
  page,
  browserName,
}) => {
  const run = runId(browserName);
  const modelName = `Sống ${run}`;
  const alt = `${modelName}, ảnh 1`;

  await page.goto('/fleet/models/new');
  await signIn(page, 'chu', requiredEnv('E2E_OWNER_PASSWORD'));
  await page.getByLabel('Tên dòng xe', { exact: true }).fill(modelName);
  await page.getByLabel('Dung tích', { exact: true }).fill('125');
  await page.getByLabel('Giá ngày', { exact: true }).fill('150000');
  await page.getByLabel('Giá tuần', { exact: true }).fill('900000');
  await page.getByLabel('Giá tháng', { exact: true }).fill('2500000');
  await page.getByLabel('Giá giờ', { exact: true }).fill('30000');
  await page.getByLabel('Tiền cọc', { exact: true }).fill('2000000');
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(page).toHaveURL(/\/fleet$/);
  const modelPath =
    (await page.getByRole('link', { name: modelName, exact: true }).getAttribute('href')) ?? '';
  const modelId = modelPath.split('/').at(-1) ?? '';
  expect(modelId).not.toBe('');

  // The real models (hundreds of MB) never run here: the photo and its map go in through the api.
  const uploaded = await page.request.post('/api/v1/photos', {
    headers: WRITE_HEADERS,
    multipart: {
      clientId: randomUUID(),
      ownerType: 'BIKE_MODEL',
      kind: 'BIKE_MODEL',
      ownerId: modelId,
      takenAt: '',
      file: {
        name: 'model.jpg',
        mimeType: 'image/jpeg',
        buffer: await drawn(page, 'image/jpeg', PHOTO_SIZE),
      },
    },
  });
  expect(uploaded.ok()).toBe(true);
  const { id } = (await uploaded.json()) as { id: string };
  const depth = await page.request.put(`/api/v1/photos/${id}/depth`, {
    headers: WRITE_HEADERS,
    multipart: {
      file: {
        name: `${id}.depth.png`,
        mimeType: 'image/png',
        buffer: await drawn(page, 'image/png', MAP_SIZE),
      },
    },
  });
  expect(depth.ok()).toBe(true);

  await page.goto(modelPath);
  const photo = page
    .getByRole('list', { name: 'Ảnh', exact: true })
    .getByRole('listitem')
    .filter({ has: page.getByRole('img', { name: alt }) });
  await expect(photo.getByText('Đã có ảnh sống', { exact: true })).toBeVisible();
  await expect(photo.getByRole('button', { name: 'Làm lại' })).toBeEnabled();

  await photo.getByRole('button', { name: 'Xem thử' }).click();
  const preview = page.getByRole('dialog', { name: 'Xem thử ảnh sống' });
  await expect(preview.locator('canvas')).toHaveCount(1);
  // The photo comes back through the api as a blob (img-src blob:), so WebGL may read it.
  await expect(preview.getByRole('img', { name: alt })).toHaveAttribute('src', /^blob:/);
  const webgl = await page.evaluate(
    () => document.createElement('canvas').getContext('webgl') !== null,
  );
  if (webgl) {
    await expect(preview.locator('[data-living="on"] > canvas')).toHaveCount(1);
  } else {
    await expect(
      preview.getByText('Máy này không vẽ được ảnh sống, nên chỉ hiện ảnh tĩnh.'),
    ).toBeVisible();
  }
  await preview.getByRole('button', { name: 'Đóng' }).click();
  await expect(preview).toBeHidden();
});

test('A2 lets the living photo maker download and run its models, and nothing more', async ({
  request,
}) => {
  const csp = (await request.get('/')).headers()['content-security-policy'] ?? '';
  expect(csp).toContain("script-src 'self' 'wasm-unsafe-eval';");
  expect(csp).not.toContain("'unsafe-eval'");
  expect(csp).toContain(
    "connect-src 'self' https://huggingface.co https://*.huggingface.co https://*.hf.co;",
  );
  expect(csp).toMatch(/img-src 'self' data: blob:[^;]*;/);
});
