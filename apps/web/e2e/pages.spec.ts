import { chatLink, normalizeHandle } from '@motorent/contracts/chat';
import type { Locator, Page } from '@playwright/test';
import { expect, test } from './support/csp-test';
import { TEST_HANDLES } from './support/global-setup';
import { islands, shownIsland } from './support/home-page';
import {
  SEED_FAQ,
  SEED_GUIDE,
  SEED_MODEL_DESCRIPTION_EN,
  SEED_MODELS,
  SEED_PLATES,
} from './support/seed';
import { ADMIN_URL } from './support/shop-api';

const { evo, lead } = SEED_MODELS;
/** How long the page stands still before the test counts the map requests. */
const QUIET_MS = 1_000;
/** A model's poster on the bikes page. */
const card = (page: Page, name: string) =>
  page.getByRole('article').filter({ has: page.getByRole('heading', { name, exact: true }) });
/** Opens a poster of the bikes page, unless it is its row's open one already. */
async function openPoster(page: Page, name: string): Promise<Locator> {
  const poster = card(page, name);
  // Until the page is hydrated a click does nothing.
  await expect(async () => {
    const open = poster.getByRole('button');
    if (await open.isVisible()) await open.click({ timeout: QUIET_MS });
    await expect(poster).toHaveAttribute('data-open', 'true', { timeout: QUIET_MS });
  }).toPass();
  return poster;
}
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

  // The electric model, the seed's Evo, leads: its island is the one on show. Read in the section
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
  // Free today: the island says nothing (the design shows no tag).
  await expect(section.locator('[data-tone]')).toHaveCount(0);
  // The client has taken over the section (it marks the Evo's cut-out ready once its depth map is
  // in): a click before that would be lost.
  await expect(shown.locator('[data-cutout]')).toHaveAttribute('data-mask', 'ready');

  // Each seed bike chosen in the list comes on show, and Lead, which is not free, with today's
  // status (both have a photo, so both have an island).
  for (const model of [lead, evo]) {
    const choice = bikes.getByRole('button', { name: model.name, exact: true });
    await choice.click();
    await expect(choice).toHaveAttribute('aria-current', 'true');
    await expect(shown.getByRole('img', { name: model.name, exact: true })).toBeAttached();
    const status = section.locator('[data-tone]');
    if (model === lead) await expect(status).toHaveText(STATUS[lead.name] ?? '');
    else await expect(status).toHaveCount(0);
  }

  await section.getByRole('link', { name: 'See the bikes' }).click();
  await expect(page).toHaveURL(/\/en\/bikes$/);
  await expect(card(page, evo.name)).toContainText('Available today');
  await expect(card(page, lead.name)).toContainText('In maintenance');
  // On this wide screen a poster stands narrow until it is opened, unless it is its row's first.
  const open = card(page, lead.name).getByRole('button');
  if (await open.isVisible()) await open.click();
  await card(page, lead.name).getByRole('link', { name: 'See the Lead' }).click();
  await expect(page).toHaveURL(/\/en\/bikes\/e2e-lead$/);
});

test('a narrow poster opens at a click, and hands the keyboard to its link', async ({ page }) => {
  await page.goto('/en/bikes');
  const narrow = page.locator('article:not([data-open])').first();
  const name = await narrow.getByRole('heading', { level: 2 }).innerText();
  const poster = card(page, name);
  // Until the page is hydrated a click does nothing.
  await expect(async () => {
    await poster.getByRole('button').click({ timeout: QUIET_MS });
    await expect(poster).toHaveAttribute('data-open', 'true', { timeout: QUIET_MS });
  }).toPass();
  await expect(poster.getByRole('link')).toBeFocused();
  await expect(poster.getByRole('button')).toBeHidden();
});

test('a poster shows the colour of its one bike, as a chip that is no choice', async ({ page }) => {
  await page.goto('/en/bikes');
  const poster = card(page, evo.name);
  const chip = poster.getByRole('img', { name: `Red, ${SEED_PLATES.evo}, free today` });
  await expect(chip).toBeVisible();
  await expect(poster.getByRole('radio')).toHaveCount(0);
});

test('a click on the chip of a one-bike poster opens it, like the rest of it', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/en/bikes');
  const poster = card(page, evo.name);
  const chip = poster.getByRole('img', { name: `Red, ${SEED_PLATES.evo}, free today` });
  // Another poster of its row stands open, so this one is narrow.
  const row = poster.locator('xpath=..').getByRole('article');
  const names = await row.getByRole('heading', { level: 2 }).allInnerTexts();
  const other = names.find((name) => name !== evo.name);
  if (other === undefined) throw new Error('The Evo stands alone in its row.');
  await openPoster(page, other);
  await expect(poster).not.toHaveAttribute('data-open');
  await chip.scrollIntoViewIfNeeded();
  const box = await chip.boundingBox();
  if (!box) throw new Error('The chip is not on the page.');
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(poster).toHaveAttribute('data-open', 'true');
});

test('a chosen paint chip changes the bike, its line and the link', async ({ page }) => {
  await page.goto('/en/bikes');
  const poster = await openPoster(page, lead.name);
  const link = poster.getByRole('link', { name: 'See the Lead' });
  const photo = poster.locator('[data-shown] img');
  const red = poster.getByRole('radio', { name: `Red, ${SEED_PLATES.lead}, in maintenance` });
  const green = poster.getByRole('radio', {
    name: `Green, ${SEED_PLATES.leadGreen}, in maintenance`,
  });
  // Neither bike is free, so none is chosen for the guest: the red one stands there, unmarked.
  await expect(red).not.toBeChecked();
  await expect(green).not.toBeChecked();
  await expect(link).toHaveAttribute('href', `/en/bikes/${lead.slug}`);
  const redPhoto = (await photo.getAttribute('src')) ?? '';

  await green.check();
  await expect(poster.getByText('Green. In maintenance', { exact: true })).toBeVisible();
  await expect(link).toHaveAttribute(
    'href',
    `/en/bikes/${lead.slug}?bike=${SEED_PLATES.leadGreen}`,
  );
  await expect(photo).toHaveCount(1);
  await expect(photo).not.toHaveAttribute('src', redPhoto);

  // The arrow keys go from bike to bike.
  await green.focus();
  await page.keyboard.press('ArrowUp');
  await expect(red).toBeChecked();
  await expect(red).toBeFocused();
  await expect(poster.getByText('Red. In maintenance', { exact: true })).toBeVisible();
  await expect(link).toHaveAttribute('href', `/en/bikes/${lead.slug}?bike=${SEED_PLATES.lead}`);
  await expect(photo).toHaveAttribute('src', redPhoto);
});

test('on a phone every poster is a card of the same size, and the page scrolls down only', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/en/bikes');
  const cards = page.getByRole('article');
  await expect(cards.first()).toBeVisible();
  const sizes = await cards.evaluateAll((all) =>
    all.map((element) => {
      const { width, height } = element.getBoundingClientRect();
      return `${Math.round(width)} × ${Math.round(height)}`;
    }),
  );
  expect(sizes.length).toBeGreaterThan(1);
  expect(new Set(sizes).size).toBe(1);
  await expect(cards.first().getByRole('link')).toBeVisible();
  await expect(cards.first().getByRole('button')).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
});

test('a guest picks the very bike: the picture, the button and the chat name it', async ({
  page,
}) => {
  await page.goto(`/en/bikes/${lead.slug}`);
  const stage = page.getByRole('region', { name: lead.name });
  const card = stage.getByRole('group', { name: 'Pick your Lead' });
  const red = card.getByRole('radio', { name: `Red, ${SEED_PLATES.lead}, in maintenance` });
  const green = card.getByRole('radio', {
    name: `Green, ${SEED_PLATES.leadGreen}, in maintenance`,
  });
  // The seed's bikes have no year; Lead's are both in the workshop, so the chat asks for the day.
  const chat = (color: string, plate: string) =>
    chatLink(
      'WHATSAPP',
      normalizeHandle('WHATSAPP', TEST_HANDLES.WHATSAPP),
      `Hello! When can I rent the ${color} ${lead.name}, plate ${plate}?`,
    ) ?? '';
  const names = async (color: string, plate: string) => {
    const Color = `${color.charAt(0).toUpperCase()}${color.slice(1)}`;
    await expect(stage.getByRole('img', { name: `${lead.name}, ${Color}` })).toBeVisible();
    const button = stage.getByRole('link', { name: `Ask about the ${color} Lead`, exact: true });
    await expect(button).toHaveAttribute('href', chat(color, plate));
  };

  await expect(red).toBeChecked();
  await names('red', SEED_PLATES.lead);
  await green.check();
  await names('green', SEED_PLATES.leadGreen);
  await expect(stage.getByRole('img', { name: `${lead.name}, Red` })).toHaveCount(0);

  // Opened at the green one, as the bikes page links to it.
  await page.goto(`/en/bikes/${lead.slug}?bike=${SEED_PLATES.leadGreen}`);
  await expect(green).toBeChecked();
  await names('green', SEED_PLATES.leadGreen);
});

test("a model's page shows its prices, its numbers and other bikes", async ({ page }) => {
  await page.goto(`/en/bikes/${evo.slug}`);
  await expect(page.getByRole('heading', { level: 1, name: evo.name })).toBeVisible();
  // The seed's week and month cost less a day than its day.
  const prices = page.getByRole('region', { name: 'Keep it longer, pay less a day.' });
  for (const text of ['A day', '90.000 ₫', 'A month', '1.800.000 ₫', '60.000 ₫ a day']) {
    await expect(prices).toContainText(text);
  }
  await expect(prices).toContainText('Deposit 1.000.000 ₫. An extra hour costs 25.000 ₫.');
  const ride = page.getByRole('region', { name: 'Twist and go.' });
  await expect(ride.getByRole('img', { name: '1,500 W' })).toBeVisible();
  await expect(ride.getByRole('img', { name: '80 km' })).toBeVisible();
  // The fifth number and those after it stand on plain lines; an electric bike has no engine.
  await expect(ride).toContainText('750 mm');
  await expect(ride).not.toContainText('engine');

  const others = page.getByRole('region', { name: 'Other bikes' });
  await expect(others.getByRole('link').first()).toBeVisible();
  // Read through the region, not with evaluateAll on the links: that looks the names up again from
  // the page's own world, and Playwright's Firefox 159 crashes when both worlds have read an
  // element's ariaLabelledByElements.
  const hrefs = await others.evaluate((region) =>
    [...region.querySelectorAll('a')].map((link) => link.getAttribute('href')),
  );
  expect(hrefs.length).toBeGreaterThan(0);
  for (const href of hrefs) {
    expect(href).toMatch(/^\/en\/bikes\/[\w-]+$/);
    expect(href).not.toBe(`/en/bikes/${evo.slug}`);
  }
});

test('a model with no description in the language says how it rides, and nothing about it', async ({
  page,
}) => {
  // The seed gives the Evo an English description only.
  await page.goto(`/vi/bikes/${evo.slug}`);
  await expect(page.getByRole('heading', { name: 'Vặn ga là chạy.' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Giới thiệu xe' })).toHaveCount(0);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    'content',
    new RegExp(`^${evo.name} — xe điện: `),
  );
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
  await expect(table.getByRole('row', { name: new RegExp(evo.name) })).toContainText('90.000 ₫');
  await expect(page.getByText(/free within 2 km.*each extra km costs 15\.000\s₫/)).toBeVisible();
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

test('answers every question of a short FAQ on the page, and leads to each from its list', async ({
  page,
}) => {
  await page.goto('/en/faq');
  const main = page.getByRole('main');
  for (const name of SEED_FAQ.groups) {
    await expect(main.getByRole('heading', { level: 2, name })).toBeVisible();
  }
  for (const { ask, answer } of SEED_FAQ.questions) {
    await expect(main.getByRole('heading', { level: 3, name: ask })).toBeVisible();
    await expect(main.getByText(answer)).toBeVisible();
  }
  const [, , last] = SEED_FAQ.questions;
  const list = page.getByRole('navigation', { name: 'All questions' });
  await list.getByRole('link', { name: last.ask }).click();
  await expect(page).toHaveURL(/\/en\/faq#question-is-a-helmet-included$/);
  await expect(main.getByRole('heading', { level: 3, name: last.ask })).toBeInViewport();
});

test('opens the FAQ at the question an address names', async ({ page }) => {
  const [, , last] = SEED_FAQ.questions;
  // On a phone the last question stands far below the first screen.
  await page.setViewportSize({ width: 390, height: 500 });
  await page.goto('/en/faq#question-is-a-helmet-included');
  const main = page.getByRole('main');
  await expect(main.getByRole('heading', { level: 3, name: last.ask })).toBeInViewport();
  await expect(main.getByText(last.answer)).toBeInViewport();
});

/** The guest's own words, with what an address must not lose. */
const GUEST_QUESTION = 'Can I ride to Hội An & back?\nTwo of us + a dog';

for (const javaScriptEnabled of [true, false]) {
  test.describe(`the question slip ${javaScriptEnabled ? 'with' : 'without'} JavaScript`, () => {
    test.use({ javaScriptEnabled });

    test('opens WhatsApp with the words of the guest', async ({ page, context }) => {
      const asked: string[] = [];
      await context.route(/^https:\/\/wa\.me\//, (route) => {
        asked.push(route.request().url());
        return route.fulfill({ contentType: 'text/html', body: 'The chat' });
      });
      await page.goto('/en/faq');
      const box = page.getByRole('textbox', { name: 'Your question' });
      await expect(box).toHaveValue(/^Hi .+, $/);
      await box.fill(GUEST_QUESTION);
      const chat = context.waitForEvent('page');
      await page.getByRole('button', { name: 'Send on WhatsApp' }).click();
      await (await chat).waitForLoadState();
      expect(asked).toHaveLength(1);
      // A form sends its line breaks as CR LF.
      const text = new URL(asked[0] ?? '').searchParams.get('text');
      expect(text?.replaceAll('\r\n', '\n')).toBe(GUEST_QUESTION);
    });
  });
}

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
      '/en/guides/topics/road-trips',
      `/en/guides/${SEED_GUIDE.en.slug}`,
      '/en/faq',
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
  const { mapRequests } = outside;
  await page.goto('/en/prices', { waitUntil: 'load' });
  const map = page.getByRole('figure').filter({ hasText: 'Open in Google Maps' });
  await expect(map).toBeAttached();
  // A guest who has not moved has asked Google for nothing, however long the page stands.
  await page.waitForTimeout(QUIET_MS);
  expect(mapRequests).toEqual([]);

  await map.scrollIntoViewIfNeeded();
  // A map already on screen needs a nudge: it waits for the guest's first move.
  // The nudge repeats inside the poll: a page still hydrating would swallow a single one.
  await expect
    .poll(async () => {
      await page.mouse.wheel(0, 1);
      return mapRequests.length;
    })
    .toBeGreaterThan(0);
  expect(mapRequests[0]).toBe(
    'https://www.google.com/maps?q=16.0544,108.2022&z=13&hl=en&output=embed',
  );
  await expect(map).toContainText('The red pin is our shop.');

  await expect(map.getByRole('link', { name: 'Open in Google Maps' })).toHaveAttribute(
    'href',
    /^https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=16\.0544,108\.2022$/,
  );
});
