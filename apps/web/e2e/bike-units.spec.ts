import { chatLink, normalizeHandle } from '@motorent/contracts/chat';
import { publicBikeModelListSchema } from '@motorent/contracts/public-site';
import { daysBetween } from '@motorent/contracts/shop-time';
import type { APIRequestContext, Locator, Page } from '@playwright/test';
import { createTranslator } from 'next-intl';
import en from '../messages/en.json' with { type: 'json' };
import fr from '../messages/fr.json' with { type: 'json' };
import { ROUTES } from '../src/config/routes';
import { shortName } from '../src/lib/bikes/short-name';
import { violations } from './support/axe';
import { expect, test } from './support/csp-test';
import { TEST_HANDLES } from './support/global-setup';
import {
  RENTED_UNTIL_DAY,
  SEED_PICK_BIKES,
  SEED_PICK_MODEL,
  shopDateIn,
  writtenDate,
} from './support/seed-units';
import { ADMIN_URL } from './support/shop-api';

/**
 * A model with several bikes (spec 2026-12-29, §2): two free, one rented, one overdue, and a colour
 * nobody has taken a photo of. What a guest picks is what the page shows and asks for.
 */
const { red, blue, rented, overdue } = SEED_PICK_BIKES;
type Bike = (typeof SEED_PICK_BIKES)[keyof typeof SEED_PICK_BIKES];

const MODEL = SEED_PICK_MODEL.name;
const SHORT = shortName(MODEL);
const DETAIL = ROUTES.bike(SEED_PICK_MODEL.slug);
const at = (bike: Bike, locale = 'en') =>
  `/${locale}${ROUTES.bikeUnit(SEED_PICK_MODEL.slug, bike.plate)}`;

const t = createTranslator({ locale: 'en', messages: en, namespace: 'bikes' });
const chat = createTranslator({ locale: 'en', messages: en, namespace: 'chat' });
const tFr = createTranslator({ locale: 'fr', messages: fr, namespace: 'bikes' });

/** The model as the api has it. */
async function listedModel(request: APIRequestContext) {
  const response = await request.get(`${ADMIN_URL}/api/v1/public/bike-models`);
  const { data } = publicBikeModelListSchema.parse(await response.json());
  const model = data.find(({ slug }) => slug === SEED_PICK_MODEL.slug);
  if (!model) throw new Error('The api does not list the model to pick from.');
  return model;
}

/** The day the rented bike is back, in the site's two English writings: the day the seed asked for. */
async function returnDay(request: APIRequestContext) {
  const { units } = await listedModel(request);
  const day = units.find(({ plate }) => plate === rented.plate)?.availability.availableFrom;
  if (!day) throw new Error('The seed has no bike back on a day.');
  // A day apart when midnight has passed since the seed.
  expect(Math.abs(daysBetween(shopDateIn(RENTED_UNTIL_DAY), day))).toBeLessThanOrEqual(1);
  return { date: writtenDate(day), shortDate: writtenDate(day, 'short') };
}

/** What the address of a bike's own photo holds on the site, which serves it through next/image. */
async function photoAddress(request: APIRequestContext, { color }: Bike): Promise<RegExp> {
  const { photos } = await listedModel(request);
  const photo = photos.find((each) => each.color === color);
  if (!photo) throw new Error(`The seed has no photo in ${color}.`);
  const file = new URL(photo.url).pathname.split('/').slice(-2).join('/');
  return new RegExp(encodeURIComponent(file).replaceAll('.', '\\.'));
}

type Status = 'availableToday' | 'backOn' | 'rentedOut';
/** The name of a bike's radio: "White, 2024, <plate>, rented out, back on 3 January". */
function label({ color, modelYear, plate }: Bike, status: Status, date = '') {
  const paint = t(`colors.alone.${color}`);
  const title = t('units.title', { color, paint, year: String(modelYear), model: MODEL });
  return t('units.label', { title, plate, status, date });
}
/** The line under the model's name: "White, 2024. Rented out". */
function line({ color, modelYear }: Bike, status: string) {
  const paint = t(`colors.alone.${color}`);
  const title = t('units.title', { color, paint, year: String(modelYear), model: MODEL });
  return t('units.line', { title, status });
}

type Request = 'free' | 'backOn' | 'noDay';
/** The words of a bike's button, and where it leads: a chat that names the colour and the plate. */
function ask({ color, modelYear, plate }: Bike, request: Request, date = '') {
  const words = { color, paint: t(`colors.withBike.${color}`), year: String(modelYear), plate };
  const message = t(`units.message.${request}`, { ...words, date, model: MODEL });
  const handle = normalizeHandle('WHATSAPP', TEST_HANDLES.WHATSAPP);
  return {
    name: t(`units.ask.${request}`, { ...words, date, detail: 'none', model: SHORT }),
    href: chatLink('WHATSAPP', handle, message) ?? '',
  };
}

/** The top of the model's page. */
const stageOf = (page: Page) => page.getByRole('region', { name: MODEL });
const posterOf = (page: Page) =>
  page
    .getByRole('article')
    .filter({ has: page.getByRole('heading', { name: MODEL, exact: true }) });
const radioOf = (within: Locator, bike: Bike) => within.locator(`input[value="${bike.plate}"]`);
const pictureOf = (stage: Locator, { color }: Bike) =>
  stage.getByRole('img', {
    name: t('pick.photo', { model: MODEL, paint: t(`colors.alone.${color}`) }),
    exact: true,
  });

const outlineOf = (within: Locator, { color }: Bike) =>
  within.getByRole('img', {
    name: t('pick.outline', { model: MODEL, paint: t(`colors.withBike.${color}`) }),
    exact: true,
  });
const tagOf = (within: Locator) => within.getByText(t('pick.noPhoto'), { exact: true });
/** The photo on show in a poster of the bikes page; others may be laid ready. */
const shownPhoto = (poster: Locator) => poster.locator('[data-shown] img');

/** The poster open: on a wide screen a click on a narrow one does it, once the page is hydrated. */
async function openPoster(page: Page): Promise<Locator> {
  const poster = posterOf(page);
  await expect(async () => {
    const open = poster.getByRole('button');
    if (await open.isVisible()) await open.click({ timeout: 1_000 });
    await expect(poster).toHaveAttribute('data-open', 'true', { timeout: 1_000 });
  }).toPass();
  return poster;
}

async function expectAsks(stage: Locator, { name, href }: ReturnType<typeof ask>) {
  await expect(stage.getByRole('link', { name, exact: true })).toHaveAttribute('href', href);
}

test('a bike picked on the bikes page is the one its own page shows and asks for', async ({
  page,
  request,
}) => {
  const { date } = await returnDay(request);
  await page.goto(`/en${ROUTES.bikes}`);
  const poster = await openPoster(page);
  await expect(poster).toContainText(t('units.count.some', { free: 2, count: 4 }));
  await expect(shownPhoto(poster)).toHaveAttribute('src', await photoAddress(request, red));

  await poster.getByRole('radio', { name: label(rented, 'backOn', date), exact: true }).check();
  await expect(poster).toContainText(line(rented, t('status.rentedOut')));
  await expect(shownPhoto(poster)).toHaveAttribute('src', await photoAddress(request, rented));
  await poster.getByRole('link', { name: t('poster.see', { model: SHORT }) }).click();

  await expect(page).toHaveURL(at(rented));
  const stage = stageOf(page);
  await expect(radioOf(stage, rented)).toBeChecked();
  await expect(pictureOf(stage, rented)).toBeVisible();
  await expectAsks(stage, ask(rented, 'backOn', date));
  // The floating button asks for the same bike.
  const dock = page.getByRole('complementary', { name: chat('dockLabel') });
  await expect(dock.getByRole('link', { name: chat('apps.WHATSAPP') })).toHaveAttribute(
    'href',
    ask(rented, 'backOn', date).href,
  );
});

test('each colour shows its own photo', async ({ page, request }) => {
  await page.goto(`/en${DETAIL}`);
  const stage = stageOf(page);
  for (const bike of [red, rented, overdue]) {
    await radioOf(stage, bike).check();
    await expect(pictureOf(stage, bike)).toBeVisible();
    await expect(pictureOf(stage, bike)).toHaveAttribute('src', await photoAddress(request, bike));
  }
});

test('a colour with no photo is drawn on the bikes page too, and gives way to a photo', async ({
  page,
}) => {
  await page.goto(`/en${ROUTES.bikes}`);
  const poster = await openPoster(page);
  await expect(tagOf(poster)).toHaveCount(0);
  await radioOf(poster, blue).check();
  await expect(outlineOf(poster, blue)).toBeVisible();
  await expect(tagOf(poster)).toBeVisible();
  await expect(shownPhoto(poster)).toHaveCount(0);
  await radioOf(poster, red).check();
  await expect(shownPhoto(poster)).toBeVisible();
  await expect(outlineOf(poster, blue)).toHaveCount(0);
  await expect(tagOf(poster)).toHaveCount(0);
});

test('a rented bike says the day it is back, an overdue one no day at all', async ({
  page,
  request,
}) => {
  const { date, shortDate } = await returnDay(request);
  await page.goto(at(rented));
  const stage = stageOf(page);
  const card = stage.getByRole('group', { name: t('pick.title', { model: SHORT }) });
  const calendar = stage.getByRole('img', { name: t('poster.backOn', { date }), exact: true });
  await expect(card.getByRole('radio', { name: label(rented, 'backOn', date) })).toBeChecked();
  await expect(card).toContainText(t('pick.back', { date: shortDate }));
  await expect(calendar).toBeVisible();

  await card.getByRole('radio', { name: label(overdue, 'rentedOut'), exact: true }).check();
  await expect(
    stage.getByText(line(overdue, t('status.rentedOut')), { exact: true }),
  ).toBeVisible();
  await expect(calendar).toHaveCount(0);
  await expect(pictureOf(stage, overdue)).toBeVisible();
  await expectAsks(stage, ask(overdue, 'noDay'));
});

test('a colour with no photo is drawn in its own paint, never shown as another bike', async ({
  page,
}) => {
  await page.goto(`/en${DETAIL}`);
  const stage = stageOf(page);
  await expect(pictureOf(stage, red)).toBeVisible();
  await stage.getByRole('radio', { name: label(blue, 'availableToday'), exact: true }).check();
  await expect(outlineOf(stage, blue)).toBeVisible();
  await expect(tagOf(stage)).toBeVisible();
  for (const other of [red, rented, overdue]) {
    await expect(pictureOf(stage, other)).toHaveCount(0);
  }
  await expectAsks(stage, ask(blue, 'free'));
});

test('the keyboard goes from bike to bike and on to the button, and the pick loads no page', async ({
  page,
  browserName,
}) => {
  await page.goto(`/en${DETAIL}?gclid=e2e`);
  const stage = stageOf(page);
  const [first, second] = [radioOf(stage, red), radioOf(stage, blue)];
  await expect(first).toBeChecked();
  // What the page fetches ahead by itself is over before a pick is watched.
  await page.waitForLoadState('networkidle');
  const pages: string[] = [];
  page.on('request', (request) => {
    // A page, or Next's data for one.
    const isPage = request.resourceType() === 'document' || request.url().includes('_rsc=');
    if (isPage && request.url().includes(DETAIL)) pages.push(request.url());
  });
  const entries = await page.evaluate(() => window.history.length);

  // Until the page is hydrated an arrow only moves the browser's own mark; the address says when.
  await first.focus();
  await page.keyboard.press('ArrowDown');
  await expect(second).toBeChecked();
  await expect(page).toHaveURL(`/en${DETAIL}?gclid=e2e&bike=${blue.plate}`);
  await expect(second).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(first).toBeFocused();
  await expect(page).toHaveURL(`/en${DETAIL}?gclid=e2e&bike=${red.plate}`);
  expect(await page.evaluate(() => window.history.length)).toBe(entries);
  expect(pages).toEqual([]);

  // WebKit's Tab skips links on macOS and Windows, as Safari's does unless the guest turns it on.
  if (browserName !== 'webkit') {
    await page.keyboard.press('Tab');
    const { name } = ask(red, 'free');
    await expect(stage.getByRole('link', { name, exact: true })).toBeFocused();
  }
});

test('Back leaves the page after a pick, and Forward comes back to the bike picked', async ({
  page,
}) => {
  await page.goto(`/en${ROUTES.bikes}`);
  const poster = await openPoster(page);
  await poster.getByRole('link', { name: t('poster.see', { model: SHORT }) }).click();
  await expect(page).toHaveURL(at(red));
  const stage = stageOf(page);
  await radioOf(stage, overdue).check();
  await expect(page).toHaveURL(at(overdue));
  await page.goBack();
  await expect(page).toHaveURL(`/en${ROUTES.bikes}`);
  await expect(posterOf(page)).toBeVisible();
  await page.goForward();
  await expect(page).toHaveURL(at(overdue));
  await expect(radioOf(stage, overdue)).toBeChecked();
  await expect(pictureOf(stage, overdue)).toBeVisible();
  await expectAsks(stage, ask(overdue, 'noDay'));
});

test('the picked bike stays when the page is loaded again and in another language', async ({
  page,
}) => {
  await page.goto(`/en${DETAIL}`);
  const stage = stageOf(page);
  await radioOf(stage, overdue).check();
  await expect(page).toHaveURL(at(overdue));
  await page.reload();
  await expect(radioOf(stage, overdue)).toBeChecked();

  await radioOf(stage, blue).check();
  await expect(page).toHaveURL(at(blue));
  const header = page.getByRole('banner');
  await header.locator('summary').click();
  await header.getByRole('link', { name: 'Français' }).click();
  await expect(page).toHaveURL(at(blue, 'fr'));
  await expect(radioOf(stage, blue)).toBeChecked();
  const paint = tFr(`colors.withBike.${blue.color}`);
  const words = { color: blue.color, paint, year: '', plate: '', detail: 'none', model: SHORT };
  await expect(stage.getByRole('link', { name: tFr('units.ask.free', words) })).toBeVisible();
});

test.describe('without script', () => {
  test.use({ javaScriptEnabled: false });

  test('every bike is listed, and a link opens the page at its bike', async ({ page }) => {
    await page.goto(`/en${ROUTES.bikes}`);
    const poster = posterOf(page);
    for (const { plate } of Object.values(SEED_PICK_BIKES)) {
      await expect(poster.locator(`input[value="${plate}"]`)).toBeAttached();
    }
    const see = poster.getByRole('link', { name: t('poster.see', { model: SHORT }) });
    await expect(see).toHaveAttribute('href', at(red));

    await page.goto(at(overdue));
    const stage = stageOf(page);
    await expect(radioOf(stage, overdue)).toBeChecked();
    await expect(pictureOf(stage, overdue)).toBeVisible();
    await expectAsks(stage, ask(overdue, 'noDay'));

    // The button cannot follow a pick, so a click on another bike makes none.
    const row = await radioOf(stage, blue).boundingBox();
    if (!row) throw new Error('The row of the blue bike is not on the page.');
    await page.mouse.click(row.x + row.width / 2, row.y + row.height / 2);
    await expect(radioOf(stage, overdue)).toBeChecked();
  });
});

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`${colorScheme} mode`, () => {
    test.use({ colorScheme });

    // A bike with a photo and a calendar, and one that is drawn. The list is in a11y.spec.ts.
    for (const [name, bike] of Object.entries({ rented, blue })) {
      test(`the page at the ${name} bike has no WCAG 2.2 AA violation`, async ({ page }) => {
        await page.goto(at(bike));
        await expect(radioOf(stageOf(page), bike)).toBeChecked();
        expect(await violations(page)).toEqual([]);
      });
    }

    test('a bike drawn on the bikes page has no WCAG 2.2 AA violation', async ({ page }) => {
      await page.goto(`/en${ROUTES.bikes}`);
      const poster = await openPoster(page);
      await radioOf(poster, blue).check();
      await expect(tagOf(poster)).toBeVisible();
      expect(await violations(page)).toEqual([]);
    });
  });
}

test.describe('on a 320 px phone', () => {
  test.use({ viewport: { width: 320, height: 640 } });

  test('four bikes to pick from fit the screen in every length of word', async ({ page }) => {
    for (const locale of ['en', 'fr', 'vi']) {
      for (const path of [`/${locale}${ROUTES.bikes}`, at(rented, locale), at(blue, locale)]) {
        await page.goto(path);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
          `${path} is wider than the screen`,
        ).toBe(320);
      }
    }
  });
});
