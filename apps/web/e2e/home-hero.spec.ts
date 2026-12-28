import { chatLink, normalizeHandle } from '@motorent/contracts/chat';
import { publicSiteSchema } from '@motorent/contracts/public-site';
import type { APIRequestContext, Page } from '@playwright/test';
import { finiteAnimationsDone, twoFrames } from './support/animations';
import { expect, test } from './support/csp-test';
import { TEST_HANDLES } from './support/global-setup';
import { openStory } from './support/home-page';
import { loaded } from './support/images';
import { layoutShift, watchLayoutShift } from './support/layout-shift';
import { fileName } from './support/seed';
import { ADMIN_URL } from './support/shop-api';
import en from '../messages/en.json' with { type: 'json' };

/**
 * The home page's hero (spec §5.4 row 1, §5.8) with the seed's two rider pictures: the wide one
 * from 48rem, the tall one below; the title over them; the ring chat button, with the dock giving
 * way while the hero is on screen; on a phone no ring, and the dock's first button instead.
 */
const TITLE = en.home.heroTitle;
/** The phone layout's source (use-home-hero.ts), and the desktop's. */
const TALL_MEDIA = '(max-width: 47.99rem)';
const WIDE_MEDIA = '(min-width: 48rem)';
/** How far past the hero's foot the guest scrolls, then how far back up (both > the dock's 8 px). */
const PAST_HERO_PX = 300;
const BACK_UP_PX = 100;
/** A step down with the hero still on screen, longer than the dock's top zone (40 px). */
const INSIDE_HERO_PX = 100;
/** A width or height attribute written as a whole number of pixels. */
const PIXELS = /^[1-9]\d*$/;

const hero = (page: Page) => page.getByRole('region', { name: TITLE, exact: true });
/** The rider photo: decorative (alt=""), so found by its place, not by a name. */
const heroPhoto = (page: Page) => hero(page).locator('picture > img');
const dock = (page: Page) => page.getByRole('complementary', { name: en.chat.dockLabel });

/**
 * Waits until the dock follows the scroll, then stands at the top again. The dock is in the server's
 * HTML, and its scroll listener comes with an effect, up to a quarter of a second after React has
 * taken the element over: a scroll before that says nothing to it. So a small step down inside the
 * hero is made until the dock answers it (it stops standing over the hero).
 */
async function dockFollows(page: Page) {
  await expect
    .poll(async () => {
      await page.evaluate(() => window.scrollTo(0, 0));
      await twoFrames(page);
      await page.evaluate((step) => window.scrollTo(0, step), INSIDE_HERO_PX);
      await twoFrames(page);
      return dock(page).getAttribute('data-giving-way');
    })
    .toBeNull();
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(dock(page)).toHaveAttribute('data-giving-way', 'true');
  await twoFrames(page);
}

/** Scrolls down past the hero in one step. */
const scrollPastHero = (page: Page) =>
  page.evaluate((past) => {
    const foot = document.getElementById('home-hero')?.getBoundingClientRect().bottom ?? 0;
    window.scrollTo(0, window.scrollY + foot + past);
  }, PAST_HERO_PX);

const currentSrc = (image: HTMLImageElement) => image.currentSrc;

/** The file names of the seed's hero pictures, as the api lists them for the site. */
async function heroFiles(request: APIRequestContext): Promise<{ wide: string; tall: string }> {
  const response = await request.get(`${ADMIN_URL}/api/v1/public/site`);
  const { wide, tall } = publicSiteSchema.parse(await response.json()).homeHero;
  if (wide === null || tall === null) throw new Error('The seed hero pictures are not public.');
  return { wide: fileName(wide.url), tall: fileName(tall.url) };
}

test('the rider photo is in the first screen, from the wide source, with its size written', async ({
  page,
  request,
}) => {
  const files = await heroFiles(request);
  await page.goto('/en');
  const photo = heroPhoto(page);
  // Decorative: the title says what the page is.
  await expect(photo).toHaveAttribute('alt', '');
  // Each layout's box is known before its picture loads (CLS 0).
  await expect(photo).toHaveAttribute('width', PIXELS);
  await expect(photo).toHaveAttribute('height', PIXELS);
  for (const media of [TALL_MEDIA, WIDE_MEDIA]) {
    const source = hero(page).locator(`picture > source[media="${media}"]`);
    await expect(source).toHaveAttribute('width', PIXELS);
    await expect(source).toHaveAttribute('height', PIXELS);
  }
  await expect(photo).toBeInViewport();
  await expect.poll(() => photo.evaluate(loaded)).toBe(true);
  const shown = await photo.evaluate(currentSrc);
  expect(shown).toContain(files.wide);
  expect(shown).not.toContain(files.tall);
});

test('the title is in the server HTML and shows at once', async ({ page }) => {
  const response = await page.goto('/en');
  // The LCP: written by the server, not added by the client.
  expect(await response?.text()).toMatch(new RegExp(`<h1[^>]*>${TITLE.replace('.', '\\.')}</h1>`));
  const title = page.getByRole('heading', { level: 1, name: TITLE });
  await expect(title).toBeVisible();
  await expect(title).toHaveCSS('opacity', '1');
  // Never hidden or moved in: no animation runs on it or on anything round it.
  const animated = await title.evaluate((h1) =>
    document.getAnimations().some((animation) => {
      const target = animation.effect instanceof KeyframeEffect ? animation.effect.target : null;
      return target !== null && target.contains(h1);
    }),
  );
  expect(animated).toBe(false);
});

test('the first screen does not move while it loads', async ({ page }) => {
  await watchLayoutShift(page);
  await page.goto('/en');
  await expect.poll(() => heroPhoto(page).evaluate(loaded)).toBe(true);
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  // The price card and today's status have risen in.
  await finiteAnimationsDone(page);
  expect(await layoutShift(page)).toBe(0);
});

test.describe('on a 390 px phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('the rider photo comes from the tall source', async ({ page, request }) => {
    const files = await heroFiles(request);
    await page.goto('/en');
    const photo = heroPhoto(page);
    await expect.poll(() => photo.evaluate(currentSrc)).toContain(files.tall);
    expect(await photo.evaluate(currentSrc)).not.toContain(files.wide);
    await expect(photo).toBeInViewport();
    await expect.poll(() => photo.evaluate(loaded)).toBe(true);
  });

  test('one chat button stands there from the start, the others once the hero has gone', async ({
    page,
  }) => {
    await page.goto('/en');
    const first = dock(page).getByRole('link', { name: 'WhatsApp' });
    const plus = dock(page).getByRole('button', { name: en.chat.more });
    await expect(first).toBeInViewport();
    await expect(dock(page)).toHaveCSS('opacity', '1');
    await expect(plus).toBeHidden();
    await expect(hero(page).getByRole('link', { name: 'Chat on WhatsApp' })).toBeHidden();
    // A tap reaches it: nothing lies over it, and the dock lets it through.
    await first.click({ trial: true });
    // The islands wait below the first screen, so the page opens on the hero alone.
    const box = await hero(page).boundingBox();
    expect(box?.height).toBeGreaterThanOrEqual(844);

    await dockFollows(page);
    await scrollPastHero(page);
    // Gone from sight: over the hero `data-hidden` is true too, and says nothing about the scroll.
    // Two scrolls in one frame would reach the page as a single one, down.
    await expect(dock(page)).toHaveCSS('opacity', '0');
    await page.evaluate((step) => window.scrollBy(0, -step), BACK_UP_PX);
    await expect(dock(page)).toHaveAttribute('data-hidden', 'false');
    await expect(plus).toBeVisible();
  });

  test('the chat buttons take the place of the one over the hero without a layout shift', async ({
    page,
  }) => {
    await watchLayoutShift(page);
    await page.goto('/en');
    await page.evaluate(() => document.fonts.ready);
    await dockFollows(page);
    // The story comes in first, below the screen: the jump past the hero would land where it is not
    // there yet, and the footer giving way to it is not the dock's doing.
    await openStory(page);
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(dock(page)).toHaveAttribute('data-giving-way', 'true');
    await twoFrames(page);
    const shiftBefore = await layoutShift(page);
    await scrollPastHero(page);
    await expect(dock(page)).toHaveCSS('opacity', '0');
    await page.evaluate((step) => window.scrollBy(0, -step), BACK_UP_PX);
    await expect(dock(page).getByRole('button', { name: en.chat.more })).toBeInViewport();
    await finiteAnimationsDone(page);
    // Back to the top: the hero's own button stands there again.
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(dock(page)).toHaveAttribute('data-giving-way', 'true');
    await twoFrames(page);
    expect(await layoutShift(page)).toBe(shiftBefore);
  });
});

test('the chat dock waits until the hero has left the screen', async ({ page }) => {
  await page.goto('/en');
  const aside = dock(page);
  // Hidden from the server's HTML on: the hero has its own chat button.
  await expect(aside).toHaveAttribute('data-hidden', 'true');
  await expect(aside).toHaveCSS('opacity', '0');
  await dockFollows(page);
  await expect(aside).toHaveAttribute('data-hidden', 'true');

  // Down past the hero: still hidden, as on every page while the guest scrolls down.
  await scrollPastHero(page);
  await twoFrames(page);
  await expect(hero(page)).not.toBeInViewport();
  await expect(aside).toHaveAttribute('data-hidden', 'true');

  // A little way back up, the hero still off screen: the dock comes.
  await page.evaluate((step) => window.scrollBy(0, -step), BACK_UP_PX);
  await expect(hero(page)).not.toBeInViewport();
  await expect(aside).toHaveAttribute('data-hidden', 'false');
  await expect(aside).toHaveCSS('opacity', '1');
  await expect(aside.getByRole('link', { name: 'WhatsApp' })).toBeInViewport();
});

test("the ring button opens the page's first chat app with the ready message", async ({ page }) => {
  await page.goto('/en');
  const ring = hero(page).getByRole('link', { name: 'Chat on WhatsApp', exact: true });
  await expect(ring).toBeVisible();
  // The api stores the handle as chatChannelSchema normalises it (wa.me takes digits only), and
  // the site links that stored handle.
  const handle = normalizeHandle('WHATSAPP', TEST_HANDLES.WHATSAPP);
  await expect(ring).toHaveAttribute('href', chatLink('WHATSAPP', handle, en.chat.prefill) ?? '');
  await expect(ring).toHaveAttribute('target', '_blank');
});
