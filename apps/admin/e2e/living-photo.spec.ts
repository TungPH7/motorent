import { randomUUID } from 'node:crypto';
import type { Page } from '@playwright/test';
import { CSRF_HEADER, CSRF_HEADER_VALUE } from '@motorent/contracts/http';
import { MODEL_FILES, type ModelRole } from '../src/lib/living-photo/model-files';
import { expect, test } from './support/csp-test';
import { requiredEnv } from './support/env';
import { runId, signIn } from './support/rental';
import { tinyDepthModel, tinyMaskModel } from './support/tiny-onnx';

/** A 4:3 model photo, and its depth map at the long edge the maker makes (1024 px). */
const PHOTO_SIZE = { width: 1600, height: 1200 };
const MAP_SIZE = { width: 1024, height: 768 };
const WRITE_HEADERS = { [CSRF_HEADER]: CSRF_HEADER_VALUE };

/**
 * From the model files' arrival to the map's upload: two workers each compile onnxruntime's
 * WebAssembly (15 MB; about a second each in Chromium on a laptop), then run their model.
 */
const MODELS_RUN_TIMEOUT_MS = 60_000;
/** Hugging Face and its CDN: every request there that is not a pinned model file is a failure. */
const MODEL_HOSTS = /^https:\/\/([a-z0-9-]+\.)*(huggingface\.co|hf\.co)\//;
/** A PNG starts with its 8-byte signature, then the IHDR chunk: width and height at 16 and 20. */
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const PNG_WIDTH_OFFSET = 16;
const PNG_HEIGHT_OFFSET = 20;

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

/** Signs the owner in on the new model form and saves a model of the run's own. */
async function addModel(page: Page, modelName: string): Promise<{ id: string; path: string }> {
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
  const path =
    (await page.getByRole('link', { name: modelName, exact: true }).getAttribute('href')) ?? '';
  const id = path.split('/').at(-1) ?? '';
  expect(id).not.toBe('');
  return { id, path };
}

/** The drawn photo, uploaded through the api as the model's first photo; its id. */
async function addPhoto(page: Page, modelId: string): Promise<string> {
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
  return id;
}

/** The photo's card on the model's page: its badge, the maker's buttons and its progress. */
const photoCard = (page: Page, alt: string) =>
  page
    .getByRole('list', { name: 'Ảnh', exact: true })
    .getByRole('listitem')
    .filter({ has: page.getByRole('img', { name: alt }) });

/** A request the test holds until it has seen the screen while it waits. */
function gate(): { passed: Promise<void>; open: () => void } {
  let open: () => void = () => undefined;
  const passed = new Promise<void>((resolve) => {
    open = resolve;
  });
  return { passed, open };
}

test('the owner sees which model photo has a living photo and previews it', async ({
  page,
  browserName,
}) => {
  const modelName = `Sống ${runId(browserName)}`;
  const alt = `${modelName}, ảnh 1`;
  const model = await addModel(page, modelName);

  // The real models (hundreds of MB) never run here: the photo and its map go in through the api.
  const id = await addPhoto(page, model.id);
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

  await page.goto(model.path);
  const photo = photoCard(page, alt);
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

test('the owner makes a living photo: the models run as built, and the map is saved', async ({
  page,
  browserName,
}) => {
  // Each model runs in its own worker, which compiles onnxruntime's WebAssembly (15 MB) first.
  test.slow();
  const modelName = `Làm sống ${runId(browserName)}`;
  const alt = `${modelName}, ảnh 1`;
  const model = await addModel(page, modelName);
  const id = await addPhoto(page, model.id);

  // The pinned model files are tiny stand-ins of the same shape (support/tiny-onnx.ts), so the
  // built worker, onnxruntime and its WebAssembly run under A2's real CSP. A headless browser
  // usually has no WebGPU adapter, so the WebAssembly files run; the WebGPU ones are served too,
  // for a runner that has one. Anything else asked of Hugging Face fails the run, and the test.
  const unexpected: string[] = [];
  await page.route(MODEL_HOSTS, async (route) => {
    unexpected.push(route.request().url());
    await route.abort();
  });
  const tiny: Record<ModelRole, Buffer> = { mask: tinyMaskModel(), depth: tinyDepthModel() };
  const downloads = gate();
  for (const role of ['mask', 'depth'] as const) {
    for (const url of Object.values(MODEL_FILES[role])) {
      await page.route(url, async (route) => {
        await downloads.passed;
        await route.fulfill({
          contentType: 'application/octet-stream',
          // The page fetches the files across origins, as from Hugging Face.
          headers: { 'access-control-allow-origin': '*' },
          body: tiny[role],
        });
      });
    }
  }
  const upload = gate();
  await page.route(`**/api/v1/photos/${id}/depth`, async (route) => {
    await upload.passed;
    await route.continue();
  });

  await page.goto(model.path);
  const photo = photoCard(page, alt);
  await expect(photo.getByText('Chưa có ảnh sống', { exact: true })).toBeVisible();
  // From here on, nothing logs an error. The page's console also carries its workers' own logs:
  // a model that failed, also one the CSP stopped inside the worker (the browser's "Refused"
  // line from a worker does not reach Playwright, but the failure log does, and the run fails).
  // A refusal on the page itself fails the test through csp-test.
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));

  await photo.getByRole('button', { name: 'Làm ảnh sống' }).click();
  const progress = photo.getByRole('status');
  await expect(progress).toHaveText('Đang tải bộ xử lý ảnh…');
  await expect(photo.getByText(/^Lần đầu tải khoảng/)).toBeVisible();
  downloads.open();
  // Both models ran (the mask found the bike, the depth was measured): the map is being saved.
  await expect(progress).toHaveText('Đang lưu ảnh sống', { timeout: MODELS_RUN_TIMEOUT_MS });
  upload.open();

  await expect(photo.getByText('Đã có ảnh sống', { exact: true })).toBeVisible();
  await expect(page.getByText('Đã lưu ảnh sống.', { exact: true })).toBeVisible();
  await expect(photo.getByRole('status')).toHaveCount(0);
  await expect(photo.getByRole('alert')).toHaveCount(0);
  await expect(photo.getByRole('button', { name: 'Làm lại' })).toBeEnabled();
  await expect(photo.getByRole('button', { name: 'Xem thử' })).toBeVisible();

  // The api has the map: a PNG at the photo's ratio, at the maker's size.
  const query = new URLSearchParams({ ownerType: 'BIKE_MODEL', ownerId: model.id });
  const listed = await page.request.get(`/api/v1/photos?${query.toString()}`);
  expect(listed.ok()).toBe(true);
  const { data } = (await listed.json()) as { data: { id: string; depthUrl: string | null }[] };
  expect(data.find((each) => each.id === id)?.depthUrl).toMatch(/\.depth-[^/]+\.png$/);
  const map = await page.request.get(`/api/v1/photos/${id}/file?part=depth`);
  expect(map.ok()).toBe(true);
  const png = await map.body();
  expect(png.subarray(0, PNG_SIGNATURE.length).equals(PNG_SIGNATURE)).toBe(true);
  expect({
    width: png.readUInt32BE(PNG_WIDTH_OFFSET),
    height: png.readUInt32BE(PNG_HEIGHT_OFFSET),
  }).toEqual(MAP_SIZE);

  expect(unexpected).toEqual([]);
  expect(errors).toEqual([]);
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
