// Part 7: the public site (A1) as a visitor sees it, on a laptop and on a phone.
import { A1, DESKTOP, PHONE, expect, newContext, run, shot } from './lib.mjs';

async function settle(page) {
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1200);
}

await run(async (browser) => {
  const desk = await newContext(browser, DESKTOP, { locale: 'en-GB' });
  const page = await desk.newPage();
  await page.goto(`${A1}/en`);
  await expect(
    page.getByRole('heading', { level: 1, name: 'Motorbike rental in Da Nang' }),
  ).toBeVisible();
  await settle(page);
  await shot(page, '11-01-trang-chu');
  await shot(page, '11-02-trang-chu-ca-trang', { fullPage: true });

  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Bikes' }).click();
  await settle(page);
  await shot(page, '11-03-danh-sach-xe', { fullPage: true });

  await page
    .getByRole('link', { name: /Honda Lead 125/ })
    .first()
    .click();
  await expect(page.getByRole('heading', { level: 1, name: 'Honda Lead 125' })).toBeVisible();
  await settle(page);
  await shot(page, '11-04-chi-tiet-lead', { fullPage: true });

  await page.goto(`${A1}/en/bikes/honda-vision-110`);
  await settle(page);
  const prices = page.getByRole('region', { name: 'Prices' });
  await shot(page, '11-05-vision-khong-coc', { scrollTo: prices, highlight: [prices] });

  await page.goto(`${A1}/en/prices`);
  await settle(page);
  await shot(page, '11-06-bang-gia', { fullPage: true });

  await page.goto(`${A1}/en/privacy`);
  await settle(page);
  await shot(page, '11-07-chinh-sach');

  await page.goto(`${A1}/en`);
  await settle(page);
  await page.getByRole('button', { name: 'Switch to dark mode' }).click();
  await page.waitForTimeout(800);
  await shot(page, '11-08-giao-dien-toi');
  await desk.close();

  // On a phone, in Vietnamese and Korean.
  const phone = await newContext(browser, PHONE, { locale: 'en-GB' });
  const mobile = await phone.newPage();
  await mobile.goto(`${A1}/en`);
  await settle(mobile);
  await shot(mobile, '11-09-dien-thoai');
  const aside = mobile.getByRole('complementary', { name: 'Contact us' });
  await aside.getByRole('button', { name: 'More ways to contact us' }).click();
  await mobile.waitForTimeout(600);
  await shot(mobile, '11-10-nut-chat');
  await mobile.goto(`${A1}/vi`);
  await settle(mobile);
  await shot(mobile, '11-11-tieng-viet');
  await mobile.goto(`${A1}/ko/bikes`);
  await settle(mobile);
  await shot(mobile, '11-12-tieng-han');
  await phone.close();
});
