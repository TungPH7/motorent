import { expect, test } from './support/csp-test';

test('/ moves to /en for good, keeping the query', async ({ request }) => {
  const response = await request.get('/?utm_source=x&gclid=1', { maxRedirects: 0 });
  expect(response.status()).toBe(308);
  expect(response.headers()['location']).toBe('/en?utm_source=x&gclid=1');
});

for (const path of ['/de', '/de/x', '/EN', '/en/khong-co']) {
  test(`answers ${path} with a real 404 in English`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(404);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page not found');
    await expect(page.getByRole('link', { name: 'Back to the home page' })).toHaveAttribute(
      'href',
      '/en',
    );
  });
}

test('writes zh-Hans for the Chinese pages', async ({ page }) => {
  await page.goto('/zh');
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-Hans');
});

test('the language menu keeps the page and loads it in the chosen language', async ({ page }) => {
  await page.goto('/en/some-page');
  await page.getByRole('banner').getByLabel('Choose a language').click();
  await page.getByRole('banner').getByRole('link', { name: 'Français' }).click();
  await expect(page).toHaveURL(/\/fr\/some-page$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page introuvable');
});

test('a path the proxy skips still answers 404 with nosniff and no framing', async ({
  request,
}) => {
  for (const path of ['/de/x.html', '/api/nope']) {
    const response = await request.get(path);
    expect(response.status()).toBe(404);
    expect(response.headers()['x-content-type-options']).toBe('nosniff');
    expect(response.headers()['x-frame-options']).toBe('DENY');
  }
});
