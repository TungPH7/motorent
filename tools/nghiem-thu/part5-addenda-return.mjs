// Part 5: Anna extends by two days and has her bike swapped; David brings his bike back 3 hours late
// without the helmet; the shop asks him for a review.
import {
  A2,
  PHOTOS,
  DESKTOP,
  HOUR_MS,
  MINUTE_MS,
  expect,
  newContext,
  run,
  shot,
  shopInput,
  signInOwner,
} from './lib.mjs';

const SAVED = /\/contracts\/(?!new$)[^/]+$/;
const BIKE_PHOTOS = [
  ['Xe phía trước', 'xe-truoc.jpg'],
  ['Xe phía sau', 'xe-sau.jpg'],
  ['Xe bên trái', 'xe-trai.jpg'],
  ['Xe bên phải', 'xe-phai.jpg'],
  ['Đồng hồ km', 'dong-ho-km.jpg'],
];

async function openContract(page, guest) {
  await page.goto(`${A2}/contracts`);
  await page
    .getByRole('link', { name: new RegExp(guest) })
    .first()
    .click();
  await expect(page.getByRole('heading', { name: guest, level: 1 })).toBeVisible();
}

await run(async (browser) => {
  const desk = await newContext(browser, DESKTOP);
  const page = await desk.newPage();
  await signInOwner(page, '/contracts');

  // ---- 08 extension
  await openContract(page, 'Anna Weber');
  const extend = page.getByRole('link', { name: 'Gia hạn', exact: true });
  await shot(page, '08-01-trang-hop-dong', {
    highlight: [
      extend,
      page.getByRole('link', { name: 'Đổi xe', exact: true }),
      page.getByRole('link', { name: 'Trả xe', exact: true }),
    ],
  });
  await extend.click();
  const newReturn = page.getByLabel('Giờ trả mới', { exact: true });
  await expect(newReturn).toBeVisible();
  const current = (await page.getByText(/Giờ trả hiện tại:/).textContent()) ?? '';
  const [, hh, mm, dd, mo, yy] = current.match(/(\d{2}):(\d{2}) (\d{2})\/(\d{2})\/(\d{2})/) ?? [];
  const oldReturn = new Date(`20${yy}-${mo}-${dd}T${hh}:${mm}:00+07:00`);
  const plusTwoDays = shopInput(new Date(oldReturn.getTime() + 48 * HOUR_MS));
  await newReturn.fill(plusTwoDays);
  await expect(page.getByText('Giá niêm yết thêm: 300.000 đ')).toBeVisible();
  // Anna is away in Hoi An: she pays the extension by transfer.
  await page.getByLabel('Hình thức', { exact: true }).selectOption('TRANSFER');
  await shot(page, '08-02-gia-han', { fullPage: true });
  await page.getByRole('button', { name: 'Lưu phụ lục gia hạn' }).click();
  await expect(page).toHaveURL(SAVED);
  await expect(page.getByText(/Tiền thêm: niêm yết 300\.000 đ/)).toBeVisible();
  await page
    .getByRole('list', { name: 'Ảnh tin nhắn gia hạn' })
    .getByLabel('Ảnh tin nhắn với khách', { exact: true })
    .setInputFiles(`${PHOTOS}/tin-nhan.jpg`);
  await expect(page.getByRole('list', { name: 'Ảnh tin nhắn gia hạn' })).toContainText('1 ảnh', {
    timeout: 30_000,
  });
  await page.waitForTimeout(500);
  await shot(page, '08-03-da-gia-han', {
    scrollTo: page.getByText(/Tiền thêm: niêm yết 300\.000 đ/),
  });

  // ---- 08 swap
  // "Giờ đổi" starts at the current minute, rounded down. Opened in the minute the extension was
  // paid, it would put that payment on the new bike. A person takes longer: wait for the next minute.
  await page.waitForTimeout(60_000 - (Date.now() % 60_000) + 1_000);
  await page.getByRole('link', { name: 'Đổi xe', exact: true }).click();
  const bikes = page.getByLabel('Xe mới', { exact: true });
  const value = await bikes.locator('option', { hasText: '43B1-678.90' }).getAttribute('value');
  await bikes.selectOption(value ?? '');
  await page.getByLabel('Số km xe cũ', { exact: true }).fill('1260');
  await page.getByLabel('Lý do đổi xe', { exact: true }).fill('Xe chết máy giữa đường');
  await shot(page, '08-04-doi-xe', { fullPage: true });
  await page.getByRole('button', { name: 'Lưu phụ lục đổi xe' }).click();
  await expect(page).toHaveURL(SAVED);
  for (const side of ['Ảnh xe nhận về', 'Ảnh xe giao mới']) {
    const list = page.getByRole('list', { name: side });
    for (const [label, file] of BIKE_PHOTOS) {
      await list.getByLabel(label, { exact: true }).setInputFiles(`${PHOTOS}/${file}`);
    }
    await expect(list.getByText('Chưa có', { exact: true })).toHaveCount(0, { timeout: 30_000 });
  }
  await shot(page, '08-05-anh-doi-xe', {
    scrollTo: page.getByRole('list', { name: 'Ảnh xe nhận về' }),
    top: true,
  });
  await page.goto(`${A2}/calendar`);
  await page.waitForTimeout(800);
  await shot(page, '08-06-lich-sau-doi-xe');

  // ---- 09 return, 3 hours late, helmet lost
  await openContract(page, 'David Brown');
  const period =
    (await page
      .getByText(/\d{2}:\d{2} \d{2}\/\d{2}\/\d{2} – \d{2}:\d{2} \d{2}\/\d{2}\/\d{2}/)
      .first()
      .textContent()) ?? '';
  const [, dh, dm, dd2, dmo, dyy] =
    period.split('–')[1].match(/(\d{2}):(\d{2}) (\d{2})\/(\d{2})\/(\d{2})/) ?? [];
  const due = new Date(`20${dyy}-${dmo}-${dd2}T${dh}:${dm}:00+07:00`);
  await page.getByRole('link', { name: 'Trả xe', exact: true }).click();
  await page
    .getByLabel('Giờ trả', { exact: true })
    .fill(shopInput(new Date(due.getTime() + 3 * HOUR_MS)));
  await page.getByLabel('Số km lúc trả', { exact: true }).fill('8400');
  const helmets = page.getByLabel(/Số mũ/).first();
  if (await helmets.count()) await helmets.fill('0');
  const returnPhotos = page.getByRole('list', { name: 'Ảnh trả xe' });
  for (const [label, file] of BIKE_PHOTOS) {
    await returnPhotos.getByLabel(label, { exact: true }).setInputFiles(`${PHOTOS}/${file}`);
  }
  await page.waitForTimeout(500);
  await shot(page, '09-01-tra-xe-tre', { fullPage: true });
  await page.getByRole('button', { name: 'Thêm mục bảng phí' }).click();
  const item = page.getByLabel('Mục', { exact: true });
  const helmet = await item.locator('option', { hasText: 'Mất mũ bảo hiểm' }).getAttribute('value');
  await item.selectOption(helmet ?? '');
  await expect(page.getByText('Trừ vào cọc: 190.000 đ')).toBeVisible();
  await expect(page.getByText('Hoàn cọc: 1.810.000 đ')).toBeVisible();
  await page.waitForTimeout(500);
  await shot(page, '09-02-tra-xe-tong-ket', { fullPage: true });
  await page.getByRole('button', { name: 'Lưu biên bản trả xe' }).click();
  await expect(page).toHaveURL(SAVED);
  await page.waitForTimeout(600);
  await shot(page, '09-03-da-tra-xe', { fullPage: true });
  await desk.close();
});
