import { MINUTES_PER_DAY, rentalPrice } from '@motorent/contracts/pricing';
import type { Locator, Page } from '@playwright/test';
import { violations } from './support/axe';
import { expect, test } from './support/csp-test';
import { tabTo } from './support/keyboard';
import { SEED_MODELS } from './support/seed';

const PRICES = '/en/prices';
const PHONE = { width: 390, height: 844 };
/** The leaves' digits (price-page/preload-digits.ts). */
const DIGITS = /google-sans-flex-sign-digits[^"'>\s]*\.woff2/;
/** How long a page stands after its load before the test looks at what it asked for. */
const SETTLE_MS = 1_000;
/** What the sign shows until the visitor picks another number of days. */
const START_DAYS = 4;

type SeedModel = (typeof SEED_MODELS)[keyof typeof SEED_MODELS];
const MODELS: readonly SeedModel[] = Object.values(SEED_MODELS);

/** What that many days cost, by the shop's own rule. */
const totalVnd = (model: SeedModel, days: number) =>
  rentalPrice(model, days * MINUTES_PER_DAY).totalVnd;
/** "1.080.000", as the shop writes dong. */
const dong = (vnd: number) => vnd.toLocaleString('vi-VN');

const escaped = (text: string) => text.replaceAll(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`);

/** A model's row on the sign, by the sentence a screen reader hears for it. */
const row = (page: Page, model: SeedModel) =>
  page
    .getByRole('main')
    .getByRole('listitem')
    .filter({ hasText: `${model.name}: ` });
const sentence = (page: Page, model: SeedModel) => row(page, model).locator('[data-sentence]');
const picker = (page: Page) => page.getByRole('group', { name: 'How many days?' });
const key = (page: Page, name: string) => picker(page).getByRole('button', { name, exact: true });

/** What stands for a leaf still turning: no digit looks like it. */
const TURNING = '~';

/**
 * The digits the eye sees on the leaves of `place`, and `TURNING` for a leaf whose flap is there.
 * Read from `place` itself: evaluateAll would look the place's name up again from the page's own
 * world, and Playwright's Firefox 159 crashes when both worlds have read an element's
 * ariaLabelledByElements.
 */
const digitsOn = (place: Locator) =>
  place.evaluate(
    (element, turning) =>
      [...element.querySelectorAll('[data-leaf]')]
        .map((leaf) => {
          const parts = [...leaf.querySelectorAll('[data-flap] > *')];
          const still = parts.every((part) => getComputedStyle(part).visibility === 'hidden');
          return still ? (leaf.firstElementChild?.textContent ?? '') : turning;
        })
        .join(''),
    TURNING,
  );

/** The sign has come to rest on these days: the picker, the list's name and every seed bike's total. */
async function expectSignAt(page: Page, days: number) {
  await expect(
    page.getByRole('list', { name: `Total for ${days} days`, exact: true }),
  ).toBeVisible();
  await expect.poll(() => digitsOn(picker(page))).toBe(String(days));
  for (const model of MODELS) {
    const total = totalVnd(model, days);
    await expect.poll(() => digitsOn(row(page, model)), model.name).toBe(String(total));
    // Told once the visitor has stopped, with the days it is for.
    // Anchored on both sides: "1.600.000 ₫" ends like "600.000 ₫". Between them, the estimate.
    await expect(sentence(page, model)).toHaveText(
      new RegExp(`^${escaped(`${model.name}: ${dong(total)}`)}\\s₫(, ≈ .+,)? for ${days} days$`),
    );
  }
}

/** Opens the page and waits until it answers: the sign is in the server's HTML before that. */
async function openPrices(page: Page) {
  await page.goto(PRICES);
  await page.waitForFunction(() =>
    Object.keys(document.querySelector('main [role="group"] button') ?? {}).some((name) =>
      name.startsWith('__react'),
    ),
  );
}

test('choosing 7 days turns every total to the price of a week', async ({ page }) => {
  await openPrices(page);
  await expectSignAt(page, START_DAYS);
  await key(page, '7 days').click();
  await expectSignAt(page, 7);
  // The message to the shop is about the days chosen.
  await expect(page.getByRole('link', { name: 'Message us about 7 days' })).toHaveAttribute(
    'href',
    /(%20|\+)7(%20|\+)days/,
  );
});

test('the digits of the leaves are asked for with the page, once, and on no other page', async ({
  page,
  browserName,
}) => {
  const asked: string[] = [];
  page.on('request', (sent) => {
    if (DIGITS.test(sent.url())) asked.push(sent.url());
  });
  /** The preloads of the digits that came with the page's answer: Next sends a font's as a header. */
  const open = async (path: string) => {
    const response = await page.goto(path, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(SETTLE_MS);
    return (response?.headers().link ?? '').split(/,\s*(?=<)/).filter((link) => DIGITS.test(link));
  };

  // The other pages first: once a tab holds the font, a browser takes it from its cache. They link
  // to this one, and what the router fetches ahead of a click must not bring the font either.
  for (const path of ['/en', '/en/bikes']) {
    expect(await open(path), path).toEqual([]);
    expect(asked, path).toEqual([]);
  }

  const ahead = await open(PRICES);
  // The file the stylesheet asks for, as a browser resolves it.
  const face = await page.evaluate(() => {
    for (const sheet of document.styleSheets) {
      for (const rule of sheet.cssRules) {
        if (!(rule instanceof CSSFontFaceRule) || !rule.cssText.includes('Sign Digits')) continue;
        const url = /url\(["']?([^"')]+)/.exec(rule.cssText)?.[1] ?? '';
        return new URL(url, sheet.href ?? document.baseURI).href;
      }
    }
    return '';
  });
  expect(face).toMatch(DIGITS);
  // The same file, in the mode fonts are asked for (a bare crossorigin is "anonymous"): with
  // either one different the browser would download it twice.
  expect(ahead).toEqual([
    `<${new URL(face).pathname}>; rel=preload; as="font"; crossorigin=""; type="font/woff2"`,
  ]);
  expect([...new Set(asked)]).toEqual([face]);
  // Firefox asks its cache for every preloaded font once more, and csp-test's route turns that cache
  // off: only there a second request says nothing.
  if (browserName !== 'firefox') expect(asked).toHaveLength(1);
});

for (const viewport of [PHONE, { width: 1440, height: 900 }]) {
  test(`the price list keeps its room until it is read, ${viewport.width} px wide`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto(PRICES);
    await page.evaluate(() => document.fonts.ready);
    const board = page.getByRole('region', { name: 'Full price list' });
    const height = () =>
      board.evaluate((element) => Math.round(element.getBoundingClientRect().height));
    const kept = await height();
    for (const table of await board.locator('table:visible').all())
      await table.scrollIntoViewIfNeeded();
    expect(Math.abs((await height()) - kept)).toBeLessThanOrEqual(2);
  });
}

test('ten quick presses end on the right day, no leaf left between two digits', async ({
  page,
}) => {
  await openPrices(page);
  // Quicker than a leaf turns: each press but the first cuts the turns before it short.
  await key(page, 'One day more').click({ clickCount: 10 });
  await expectSignAt(page, START_DAYS + 10);
});

test('the days are chosen with the keyboard alone', async ({ page }) => {
  await openPrices(page);
  const less = key(page, 'One day less');
  await tabTo(page, less);
  await expect(less).toBeFocused();
  await expect(less).toHaveCSS('outline-style', 'solid');
  await page.keyboard.press('Enter');
  await expectSignAt(page, START_DAYS - 1);

  await page.keyboard.press('Tab');
  await expect(key(page, 'One day more')).toBeFocused();
  await page.keyboard.press('Space');
  await page.keyboard.press('Space');
  await expectSignAt(page, START_DAYS + 1);

  const fortnight = key(page, '14 days');
  await tabTo(page, fortnight);
  await page.keyboard.press('Enter');
  await expectSignAt(page, 14);
  // The key keeps the focus: the next choice starts from it.
  await expect(fortnight).toBeFocused();
});

test('with reduced motion the totals change without the flip', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openPrices(page);
  await key(page, '7 days').click();
  await expectSignAt(page, 7);
  const flaps = page.getByRole('main').locator('[data-flap] > *');
  // The leaves did turn, in no time.
  await expect(flaps).not.toHaveCount(0);
  const seconds = await flaps.evaluateAll((all) =>
    all.flatMap((flap) => {
      const { animationDelay, animationDuration } = getComputedStyle(flap);
      return [parseFloat(animationDelay), parseFloat(animationDuration)];
    }),
  );
  expect(Math.max(...seconds)).toBe(0);
});

test.describe('without script', () => {
  test.use({ javaScriptEnabled: false });

  test('the prices of 4 days are there', async ({ page }) => {
    await page.goto(PRICES);
    await expectSignAt(page, START_DAYS);
  });
});

// The page as it opens, on a wide screen, is checked in a11y.spec.ts.
for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`${colorScheme} mode`, () => {
    test.use({ colorScheme, viewport: PHONE });

    test('a month chosen on a phone has no WCAG 2.2 AA violation', async ({ page }) => {
      await openPrices(page);
      await key(page, '30 days').click();
      await expectSignAt(page, 30);
      expect(await violations(page)).toEqual([]);
    });
  });
}
