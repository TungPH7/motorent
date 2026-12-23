import type { Page } from '@playwright/test';
import { expect, test } from './support/csp-test';
import { TEST_REVIEW_URL } from './support/global-setup';
import { SEED_FAQ, SEED_GUIDE, SEED_MODEL_DESCRIPTION_EN, SEED_MODELS } from './support/seed';
import { ADMIN_URL } from './support/shop-api';

const { evo, lead } = SEED_MODELS;
/** How long the page stands still before the test counts the tile requests. */
const QUIET_MS = 1_000;
const card = (page: Page, name: string) =>
  page.getByRole('article').filter({ has: page.getByRole('heading', { name, exact: true }) });

test('the home page leads with the electric bike, then the bikes with their status', async ({
  page,
}) => {
  await page.goto('/en');
  await expect(
    page.getByRole('heading', { level: 1, name: 'Motorbike rental in Da Nang' }),
  ).toBeVisible();
  const still = page.getByRole('img', { name: evo.name, exact: true });
  await expect(still).toHaveAttribute('src', /^\/_next\/image\?url=%2Fphotos%2Fbike-models%2F/);
  await expect
    .poll(() => still.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0))
    .toBe(true);
  await expect(card(page, evo.name)).toContainText('Available today');
  await expect(card(page, lead.name)).toContainText('In maintenance');
  await expect(page.getByText('Bikes from ₫90,000 a day')).toBeVisible();

  await card(page, lead.name).getByRole('link').click();
  await expect(page).toHaveURL(/\/en\/bikes\/e2e-lead$/);
});

test("a model's page shows its prices, specs and summary", async ({ page }) => {
  await page.goto(`/en/bikes/${evo.slug}`);
  await expect(page.getByRole('heading', { level: 1, name: evo.name })).toBeVisible();
  const prices = page.getByRole('region', { name: 'Prices' });
  for (const text of ['Per hour', '₫25,000', 'Per day', '₫90,000', 'Per month', '₫1,800,000']) {
    await expect(prices).toContainText(text);
  }
  await expect(prices).toContainText('₫1,000,000');
  const specs = page.getByRole('region', { name: 'Specs' });
  await expect(specs).toContainText('1,500 W');
  await expect(specs).toContainText('80 km');
  await expect(specs).not.toContainText('Engine');
});

test('a model with no description in the language leads with its spec sentence', async ({
  page,
}) => {
  // The seed gives the Evo an English description only, so Vietnamese falls back to the specs.
  await page.goto(`/vi/bikes/${evo.slug}`);
  await expect(page.getByText(`${evo.name} — xe điện: `)).toBeVisible();
});

test('an unknown model answers 404', async ({ page }) => {
  const response = await page.goto('/en/bikes/no-such-bike');
  expect(response?.status()).toBe(404);
});

test('the prices page has the table and the delivery rule', async ({ page }) => {
  await page.goto('/en/prices');
  const table = page.getByRole('table', {
    name: 'Rental prices by bike and plan, in Vietnamese dong',
  });
  await expect(table.getByRole('row', { name: new RegExp(evo.name) })).toContainText('₫90,000');
  await expect(page.getByText(/free within 2 km.*₫15,000 per km/)).toBeVisible();
});

test('the privacy page names the shop', async ({ page, request }) => {
  const site = (await (await request.get(`${ADMIN_URL}/api/v1/public/site`)).json()) as {
    shopName: string;
    shortName: string;
  };
  await page.goto('/en/privacy');
  await expect(page.getByRole('heading', { level: 1, name: 'Privacy' })).toBeVisible();
  await expect(page.getByText(`${site.shortName || site.shopName} runs this site.`)).toBeVisible();
});

test('answers a question in place', async ({ page }) => {
  await page.goto('/en/faq');
  const [, second] = SEED_FAQ.questions;
  const answer = page.getByText(second.answer);
  await expect(answer).toBeHidden();
  await page.getByRole('heading', { level: 2, name: second.ask }).click();
  await expect(answer).toBeVisible();
  await expect(page).toHaveURL(/\/en\/faq$/);
});

test('has pages only in their languages', async ({ page }) => {
  expect((await page.goto('/vi/about'))?.status()).toBe(200);
  expect((await page.goto('/en/about'))?.status()).toBe(404);
  await page.goto('/en');
  const footer = page.getByRole('contentinfo');
  await expect(footer.getByRole('link', { name: 'FAQ', exact: true })).toBeVisible();
  await expect(footer.getByRole('link', { name: 'About', exact: true })).toHaveCount(0);
});

test('keeps a privacy page in every language', async ({ page }) => {
  expect((await page.goto('/ko/privacy'))?.status()).toBe(200);
});

test("shows a model's description", async ({ page }) => {
  await page.goto(`/en/bikes/${evo.slug}`);
  await expect(page.getByRole('heading', { name: 'About this bike' })).toBeVisible();
  await expect(page.getByText(SEED_MODEL_DESCRIPTION_EN)).toBeVisible();
});

test.describe('on a 375 px phone', () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test('no page scrolls sideways', async ({ page }) => {
    for (const path of [
      '/en',
      '/vi/bikes',
      `/ko/bikes/${evo.slug}`,
      '/fr/prices',
      '/vi/privacy',
      '/en/guides',
      `/en/guides/${SEED_GUIDE.en.slug}`,
    ]) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        `${path} is wider than the screen`,
      ).toBe(375);
    }
  });
});

test('loads the delivery map only once the guest scrolls', async ({ page, outside }) => {
  const { tileRequests } = outside;
  await page.goto('/en/prices', { waitUntil: 'load' });
  const map = page.getByRole('figure').filter({ hasText: 'Open in Google Maps' });
  await expect(map).toBeAttached();
  // A guest who has not moved has cost the tile server nothing, however long the page stands.
  await page.waitForTimeout(QUIET_MS);
  expect(tileRequests).toEqual([]);

  await map.scrollIntoViewIfNeeded();
  // A map already on screen needs a nudge: the tiles wait for the guest's first move.
  // The nudge repeats inside the poll: a page still hydrating would swallow a single one.
  await expect
    .poll(async () => {
      await page.mouse.wheel(0, 1);
      return tileRequests.length;
    })
    .toBeGreaterThan(0);

  await expect(map.getByRole('link', { name: 'Open in Google Maps' })).toHaveAttribute(
    'href',
    /^https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=16\.0544,108\.2022$/,
  );
  await expect(map.getByRole('link', { name: '© OpenStreetMap contributors' })).toHaveAttribute(
    'href',
    'https://www.openstreetmap.org/copyright',
  );
});

test('shows the Google rating', async ({ page }) => {
  await page.goto('/en');
  const rating = page.getByRole('region', { name: 'Rated on Google' });
  await expect(rating.getByRole('heading', { level: 2, name: 'Rated on Google' })).toBeVisible();
  await expect(rating.getByText('4.8', { exact: true })).toBeVisible();
  await expect(rating).toContainText('120 reviews');
  await expect(rating.getByRole('link', { name: 'Read the reviews on Google' })).toHaveAttribute(
    'href',
    TEST_REVIEW_URL,
  );
});
