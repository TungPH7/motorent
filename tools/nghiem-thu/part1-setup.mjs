// Part 1: the owner signs in, adds a staff account, sets up the shop, its fees, book, chat and fleet.
import {
  A2,
  PHOTOS,
  DESKTOP,
  expect,
  newContext,
  run,
  shot,
  signIn,
  OWNER_PASSWORD,
  STAFF_PASSWORD,
} from './lib.mjs';

await run(async (browser) => {
  const context = await newContext(browser, DESKTOP);
  const page = await context.newPage();

  // ---- 01 sign in and accounts
  await page.goto(`${A2}/`);
  await expect(page.getByRole('button', { name: 'Đăng nhập' })).toBeVisible();
  await page.getByLabel('Tên đăng nhập', { exact: true }).fill('chu');
  await page.getByLabel('Mật khẩu', { exact: true }).fill(OWNER_PASSWORD);
  await shot(page, '01-01-dang-nhap', {
    highlight: [page.getByRole('button', { name: 'Đăng nhập' })],
  });
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await expect(page.getByRole('heading', { name: 'Hôm nay', level: 1 })).toBeVisible();
  await shot(page, '01-02-hom-nay-trong');

  await page.getByRole('link', { name: 'Người dùng' }).first().click();
  await expect(page.getByRole('heading', { name: 'Người dùng' })).toBeVisible();
  await shot(page, '01-03-nguoi-dung', {
    highlight: [page.getByRole('link', { name: 'Thêm tài khoản' })],
  });
  await page.getByRole('link', { name: 'Thêm tài khoản' }).click();
  await expect(page.getByRole('heading', { name: 'Thêm tài khoản' })).toBeVisible();
  await page.getByLabel('Tên đăng nhập', { exact: true }).fill('lan');
  await page.getByLabel('Tên hiển thị', { exact: true }).fill('Lan');
  await page.getByLabel('Mật khẩu', { exact: true }).fill(STAFF_PASSWORD);
  await page.getByLabel('Vai trò', { exact: true }).selectOption({ label: 'Nhân viên' });
  await shot(page, '01-04-them-tai-khoan', {
    highlight: [page.getByRole('button', { name: 'Lưu' })],
  });
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(page.getByText('@lan')).toBeVisible();
  await shot(page, '01-05-da-them-lan');

  // ---- 02 shop settings
  await page.goto(`${A2}/settings`);
  await expect(page.getByRole('heading', { name: 'Cài đặt' })).toBeVisible();
  await page.getByLabel('Tên tiệm', { exact: true }).fill('Tiệm xe máy Red Ride');
  await page.getByLabel('Tên ngắn', { exact: true }).fill('Red Ride');
  await page.getByLabel('Số điện thoại', { exact: true }).fill('+84 905 000 111');
  await page.getByLabel('Email', { exact: true }).fill('hello@example.com');
  await page.getByLabel('Địa chỉ', { exact: true }).fill('12 Hồ Nghinh, Sơn Trà, Đà Nẵng');
  await shot(page, '02-01-thong-tin-tiem');
  const sunday = page.getByRole('group', { name: 'Chủ nhật' });
  await sunday.getByLabel('Giờ đóng', { exact: true }).fill('12:00');
  await shot(page, '02-02-gio-mo-cua', { scrollTo: sunday, highlight: [sunday] });
  const save = page.getByRole('button', { name: 'Lưu', exact: true });
  await save.scrollIntoViewIfNeeded();
  await shot(page, '02-03-phi-giao-xe', { highlight: [save] });
  await save.click();
  await expect(page.getByRole('status')).toContainText('Đã lưu cài đặt.');
  await shot(page, '02-04-da-luu-cai-dat');

  await page.goto(`${A2}/settings/locations`);
  await page.getByLabel('Tên cơ sở', { exact: true }).fill('Cơ sở Sơn Trà');
  await page.getByLabel('Địa chỉ', { exact: true }).fill('12 Hồ Nghinh, Sơn Trà, Đà Nẵng');
  await shot(page, '02-05-them-co-so', {
    highlight: [page.getByRole('button', { name: 'Thêm cơ sở' })],
  });
  await page.getByRole('button', { name: 'Thêm cơ sở' }).click();
  await expect(page.getByText('Cơ sở Sơn Trà', { exact: true })).toBeVisible();
  await shot(page, '02-06-da-them-co-so');

  await page.goto(`${A2}/settings/fees`);
  for (const [name, amount] of [
    ['Mất mũ bảo hiểm', '100000'],
    ['Mất áo mưa', '50000'],
    ['Vỡ gương chiếu hậu', '150000'],
  ]) {
    await page.getByLabel('Tên khoản phí', { exact: true }).fill(name);
    await page.getByLabel('Số tiền', { exact: true }).fill(amount);
    await page.getByRole('button', { name: 'Thêm khoản phí' }).click();
    await expect(page.getByText(name, { exact: true })).toBeVisible();
  }
  await shot(page, '02-07-bang-phi');

  await page.goto(`${A2}/settings/books`);
  await page.getByLabel('Chữ đầu', { exact: true }).fill('T');
  await page.getByLabel('Số đầu', { exact: true }).fill('1');
  await page.getByLabel('Số cuối', { exact: true }).fill('50');
  await page.getByRole('button', { name: 'Thêm cuốn' }).click();
  await page.waitForTimeout(800);
  await shot(page, '02-08-cuon-hop-dong');

  await page.goto(`${A2}/settings/chat`);
  await page.getByLabel('Bật WhatsApp', { exact: true }).check();
  await page.getByLabel('Số WhatsApp', { exact: true }).fill('+84 905 000 111');
  await page.getByLabel('Bật Zalo', { exact: true }).check();
  await page.getByLabel('Số Zalo', { exact: true }).fill('0905 000 111');
  await page
    .getByLabel('Link đánh giá Google', { exact: true })
    .fill('https://g.page/r/example-shop/review');
  await shot(page, '02-09-kenh-chat', { fullPage: true });
  await page.getByRole('button', { name: 'Lưu', exact: true }).click();
  await expect(page.getByText('Đã lưu kênh chat.')).toBeVisible();

  // ---- 03 fleet
  await page.goto(`${A2}/fleet`);
  await expect(page.getByRole('heading', { name: 'Xe', exact: true })).toBeVisible();
  await shot(page, '03-01-xe-trong', {
    highlight: [page.getByRole('link', { name: 'Thêm dòng xe' })],
  });

  const models = [
    {
      name: 'Honda Lead 125',
      cc: '125',
      speed: '90',
      trunk: '37',
      day: '150000',
      week: '900000',
      month: '2500000',
      hour: '30000',
      deposit: '2000000',
    },
    {
      name: 'Honda Vision 110',
      cc: '110',
      speed: '85',
      trunk: '16',
      day: '120000',
      week: '700000',
      month: '2000000',
      hour: '25000',
      deposit: '0',
    },
  ];
  for (const [index, m] of models.entries()) {
    await page.goto(`${A2}/fleet/models/new`);
    await page.getByLabel('Tên dòng xe', { exact: true }).fill(m.name);
    await page.getByLabel('Dung tích', { exact: true }).fill(m.cc);
    await page.getByLabel('Tốc độ tối đa', { exact: true }).fill(m.speed);
    await page.getByLabel('Cốp', { exact: true }).fill(m.trunk);
    await page.getByLabel('Giá ngày', { exact: true }).fill(m.day);
    await page.getByLabel('Giá tuần', { exact: true }).fill(m.week);
    await page.getByLabel('Giá tháng', { exact: true }).fill(m.month);
    await page.getByLabel('Giá giờ', { exact: true }).fill(m.hour);
    await page.getByLabel('Tiền cọc', { exact: true }).fill(m.deposit);
    if (index === 0) {
      await shot(page, '03-02-dong-xe-thong-tin', {
        scrollTo: page.getByRole('heading', { name: 'Thông tin' }),
        top: true,
      });
      await expect(page.getByRole('row', { name: /^10 ngày / })).toContainText('1.286.000 đ');
      await shot(page, '03-03-dong-xe-gia', {
        scrollTo: page.getByRole('heading', { name: 'Giá thuê' }),
        top: true,
        highlight: [
          page.getByRole('row', { name: /^10 ngày / }),
          page.getByRole('row', { name: /^20 ngày / }),
        ],
      });
    }
    await page.getByRole('button', { name: 'Lưu' }).click();
    await expect(page).toHaveURL(/\/fleet$/);
  }
  await shot(page, '03-04-hai-dong-xe', {
    highlight: [page.getByRole('link', { name: 'Thêm xe' })],
  });

  const vehicles = [
    {
      plate: '43B1-123.45',
      model: 'Honda Lead 125',
      color: 'Trắng',
      bought: '2026-11-02',
      km: '1200',
    },
    {
      plate: '43B1-678.90',
      model: 'Honda Lead 125',
      color: 'Đen',
      bought: '2026-06-15',
      km: '3500',
    },
    {
      plate: '43B1-555.66',
      model: 'Honda Lead 125',
      color: 'Xám',
      bought: '2026-03-20',
      km: '8100',
    },
    {
      plate: '43C1-246.80',
      model: 'Honda Vision 110',
      color: 'Đỏ',
      bought: '2026-09-10',
      km: '800',
    },
  ];
  for (const [index, v] of vehicles.entries()) {
    await page.goto(`${A2}/fleet/vehicles/new`);
    await page.getByLabel('Biển số', { exact: true }).fill(v.plate);
    await page.getByLabel('Dòng xe', { exact: true }).selectOption({ label: v.model });
    await page.getByLabel('Màu', { exact: true }).selectOption({ label: v.color });
    await page.getByLabel('Ngày mua', { exact: true }).fill(v.bought);
    await page.getByLabel('Số km hiện tại', { exact: true }).fill(v.km);
    if (index === 0) await shot(page, '03-05-them-xe', { fullPage: true });
    await page.getByRole('button', { name: 'Lưu' }).click();
    await expect(page).toHaveURL(/\/fleet$/);
  }
  await shot(page, '03-06-danh-sach-xe', { fullPage: true });

  for (const [name, file] of [
    ['Honda Lead 125', 'mau-lead.jpg'],
    ['Honda Vision 110', 'mau-vision.jpg'],
  ]) {
    await page.goto(`${A2}/fleet`);
    await page.getByRole('link', { name, exact: true }).click();
    await page.getByLabel('Thêm ảnh', { exact: true }).setInputFiles(`${PHOTOS}/${file}`);
    await expect(page.getByRole('img', { name: `${name}, ảnh 1` })).toBeVisible({
      timeout: 30_000,
    });
    if (name === 'Honda Lead 125') {
      await shot(page, '03-07-anh-dong-xe', {
        scrollTo: page.getByRole('img', { name: `${name}, ảnh 1` }),
      });
    }
  }
  await context.close();
});
