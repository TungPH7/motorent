import { expect, test } from './support/csp-test';

/** Hosts of Google's tags, analytics and ads: the page must not ask any of them while measurement is off. */
const GOOGLE_HOST =
  /(^|\.)(googletagmanager|google-analytics|doubleclick|googleadservices|googlesyndication)\.|(^|\.)google\.[a-z.]+$/;
const SETTLE_MS = 1_500;

test('with measurement off, a page asks no Google host and sets up no dataLayer', async ({
  page,
}) => {
  const asked: string[] = [];
  page.on('request', (request) => {
    if (GOOGLE_HOST.test(new URL(request.url()).hostname)) asked.push(request.url());
  });
  await page.goto('/en');
  // A first interaction is what would load gtag.js.
  await page.mouse.move(100, 100);
  await page.mouse.wheel(0, 200);
  await page.waitForTimeout(SETTLE_MS);
  expect(asked).toEqual([]);
  expect(await page.evaluate(() => Reflect.get(window, 'dataLayer') === undefined)).toBe(true);
});
