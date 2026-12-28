import type { Page } from '@playwright/test';
import { expect, test } from './support/csp-test';
import { TEST_REVIEW_URL } from './support/global-setup';
import { islands, openStory, shownIsland } from './support/home-page';
import { SEED_FAQ, SEED_GUIDE, SEED_MODEL_DESCRIPTION_EN, SEED_MODELS } from './support/seed';
import { ADMIN_URL } from './support/shop-api';

const { evo, lead } = SEED_MODELS;
/** How long the page stands still before the test counts the tile requests. */
const QUIET_MS = 1_000;
/** A model's card on the bikes page. */
const card = (page: Page, name: string) =>
  page.getByRole('article').filter({ has: page.getByRole('heading', { name, exact: true }) });
/** Today's status of each seed model, in words. */
const STATUS: Record<string, string> = {
  [evo.name]: 'Available today',
  [lead.name]: 'In maintenance',
};

test('the home page puts each bike on its island with its status, then leads to the bikes', async ({
  page,
}) => {
  // The content is under test, not the motion: an island floats for ever otherwise, and Playwright
  // waits for an element to stand still before it scrolls to it or clicks it.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/en');
  await expect(
    page.getByRole('heading', { level: 1, name: 'Motorbike rental in Da Nang' }),
  ).toBeVisible();

  // The cheapest model, the seed's Evo, leads: its island is the one on show. Read in the section
  // only: the hero shows the seed's rider photo, and none of it is under test here.
  const section = islands(page);
  const bikes = section.getByRole('list', { name: 'Bikes' });
  const shown = shownIsland(page);
  const bike = shown.getByRole('img', { name: evo.name, exact: true });
  await expect(bike).toHaveAttribute('src', /^\/_next\/image\?url=%2Fphotos%2Fbike-models%2F/);
  await bike.scrollIntoViewIfNeeded();
  await expect
    .poll(() => bike.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0))
    .toBe(true);
  await expect(bikes.getByRole('button', { name: evo.name, exact: true })).toHaveAttribute(
    'aria-current',
    'true',
  );
  await expect(section.locator('[data-tone]')).toHaveText(STATUS[evo.name] ?? '');
  // The client has taken over the section (it marks the Evo's cut-out ready once its depth map is
  // in): a click before that would be lost.
  await expect(shown.locator('[data-cutout]')).toHaveAttribute('data-mask', 'ready');

  // Each seed bike chosen in the list comes on show with today's status (both have a photo, so
  // both have an island).
  for (const model of [lead, evo]) {
    const choice = bikes.getByRole('button', { name: model.name, exact: true });
    await choice.click();
    await expect(choice).toHaveAttribute('aria-current', 'true');
    await expect(shown.getByRole('img', { name: model.name, exact: true })).toBeAttached();
    await expect(section.locator('[data-tone]')).toHaveText(STATUS[model.name] ?? '');
  }

  await section.getByRole('link', { name: 'See the bikes' }).click();
  await expect(page).toHaveURL(/\/en\/bikes$/);
  await expect(card(page, evo.name)).toContainText('Available today');
  await expect(card(page, lead.name)).toContainText('In maintenance');
  await card(page, lead.name).getByRole('link').click();
  await expect(page).toHaveURL(/\/en\/bikes\/e2e-lead$/);
});

test("the home page's receipt lists the prices, its map the free delivery, and leads to every price", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/en');
  await openStory(page);
  const prices = page.getByRole('region', { name: 'Pay by the day. We bring it to you.' });
  // One group a model: its name, its day price, the longer plans'.
  const receipt = prices.locator('dl > div');
  await expect(receipt.filter({ hasText: evo.name })).toContainText('₫90,000 / day');
  await expect(receipt.filter({ hasText: evo.name })).toContainText('₫1,800,000');
  await expect(receipt.filter({ hasText: lead.name })).toContainText('₫120,000 / day');
  // The scroll is the guest's first act: the tiles come once the map is near.
  const map = prices.getByRole('figure');
  // Not Playwright's own scrolling: in WebKit it does nothing inside a `content-visibility` frame.
  await map.evaluate((figure) => figure.scrollIntoView({ block: 'center' }));
  // The nudge repeats: the map may not listen yet when the first one comes.
  await expect
    .poll(async () => {
      await page.mouse.wheel(0, 1);
      return map.locator('canvas').getAttribute('data-tiles');
    })
    .toBe('ready');
  await expect(map.locator('circle[data-role="range"]')).toBeAttached();
  await prices.getByRole('link', { name: 'All prices and delivery' }).click();
  await expect(page).toHaveURL(/\/en\/prices$/);
});

test('a ring text of the story stays round when the page is searched before it shows', async ({
  page,
}) => {
  await page.goto('/en');
  await openStory(page);
  // Reading `offsetParent` lays a frame out while it is still off screen, as find in page does.
  await page.locator('[data-story] textPath').evaluateAll((paths) => {
    for (const path of paths) void path.closest<HTMLElement>('div, span')?.offsetParent;
  });
  const stamp = page.getByRole('img', { name: 'The 1968 permit is accepted in Vietnam' });
  await stamp.evaluate((svg) => svg.scrollIntoView({ block: 'center' }));
  const ring = stamp.locator('text:has(textPath)');
  /** The text's width over its height: 1 on a ring, over 20 on a straight line. */
  const flatness = () =>
    ring.evaluate((text: SVGTextElement) => {
      const { width, height } = text.getBBox();
      return width / height;
    });
  await expect.poll(flatness).toBeLessThan(1.1);
  expect(await flatness()).toBeGreaterThan(0.9);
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
  await openStory(page);
  const rating = page.getByRole('region', { name: 'Ask the riders who came before.' });
  const decal = rating.getByRole('img', { name: 'Rated 4.8 out of 5 on Google from 120 reviews' });
  // Not Playwright's own scrolling: in WebKit it does nothing inside a `content-visibility` frame.
  await decal.evaluate((box) => box.scrollIntoView({ block: 'center' }));
  // The score counts up once seen, then rests.
  await expect(decal.getByText('4.8', { exact: true })).toBeVisible();
  await expect(decal).toContainText('120 reviews');
  await expect(rating.getByRole('link', { name: 'Read the reviews on Google' })).toHaveAttribute(
    'href',
    TEST_REVIEW_URL,
  );
});

test('the home page answers the first questions on their tickets, and leads to every question', async ({
  page,
}) => {
  await page.goto('/en');
  await openStory(page);
  const faq = page.getByRole('region', { name: 'Good to know before you ride.' });
  const tickets = faq.locator('details');
  // Not Playwright's own scrolling: in WebKit it does nothing inside a `content-visibility` frame.
  await tickets.nth(1).evaluate((ticket) => ticket.scrollIntoView({ block: 'center' }));
  // Every question is in the page's outline, on a ticket open or not.
  expect(await faq.getByRole('heading', { level: 3 }).count()).toBe(await tickets.count());
  const answer = (index: number) => tickets.nth(index).locator('p').first();
  await expect(answer(0)).toBeVisible();
  await expect(answer(1)).toBeHidden();
  await tickets.nth(1).getByRole('heading', { level: 3 }).click();
  await expect(answer(1)).toBeVisible();
  // The first stays open beside it, until the keyboard closes it.
  await expect(answer(0)).toBeVisible();
  await tickets.nth(0).locator('summary').focus();
  await page.keyboard.press('Enter');
  await expect(answer(0)).toBeHidden();
  await faq.getByRole('link', { name: 'All questions' }).click();
  await expect(page).toHaveURL(/\/en\/faq$/);
});
