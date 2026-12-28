import type { Locator, Page } from '@playwright/test';
import { RATING_COUNT_MS } from '../src/features/site/components/shop-door-rating/use-rating-count';
import { twoFrames } from './support/animations';
import { keepRealFrames, twoRealFrames } from './support/real-frames';
import { expect, test } from './support/csp-test';
import { TEST_REVIEW_URL } from './support/global-setup';
import {
  center,
  livingCanvases,
  openStory,
  readToFoot,
  scrollToIsland,
  STORY_TITLES,
  storyFrame,
  storyRoad,
} from './support/home-page';
import { loaded } from './support/images';
import { layoutShift, watchLayoutShift } from './support/layout-shift';
import { LIVING_TIMEOUT_MS, moveMouse } from './support/living-photo';
import { watchErrors } from './support/page-errors';
import { locales } from '../src/config/i18n';
import { SEED_FAQ, SEED_GUIDE, SEED_MEDIA_GUIDE, SEED_MODELS } from './support/seed';

/**
 * The home page's story below the islands (spec §5.4 rows 4–9, plan 5c) with the seed: each frame's
 * words, numbers and links, then the story as a whole. A2's e2e leaves models of its own on the
 * same stack, so a test names the seed's and never counts the models.
 */
const { evo, lead } = SEED_MODELS;
const FRAMES = Object.keys(STORY_TITLES) as (keyof typeof STORY_TITLES)[];
const PHONE = { width: 375, height: 812 };
/** A phone with little of its screen left (its keyboard is open): less than the footer's height. */
const SHORT_PHONE = { width: 375, height: 400 };
/** How far, in px, Back may leave a reader from the place they left. */
const PLACE_SLACK = 2;
/** The steps in which a test moves the page's clock through the score's count. */
const COUNT_STEP_MS = 50;
/** How far ahead of the page's own time its clock stops: further than a slow machine gets. */
const CLOCK_AHEAD_MS = 60_000;

/** Opens the story of the English home page and gives one of its frames. */
async function openFrame(page: Page, frame: keyof typeof STORY_TITLES): Promise<Locator> {
  await page.goto('/en');
  await openStory(page);
  return storyFrame(page, frame);
}

/**
 * Brings the stamps of a frame to the middle of the screen in turn, and expects their ink on the
 * paper: the drawings themselves, hidden until first seen, then stamped down.
 */
async function expectStamped(...drawings: Locator[]) {
  for (const drawing of drawings) await expect(drawing).toHaveCSS('opacity', '0');
  for (const drawing of drawings) {
    await center(drawing);
    await expect(drawing).toHaveCSS('opacity', '1');
  }
}

test('frame 4 tells the three steps, and that the shop never keeps a passport', async ({
  page,
}) => {
  const steps = await openFrame(page, 'steps');
  await expect(steps.getByRole('heading', { level: 3 })).toHaveText([
    'Message us',
    'We bring the bike',
    'Ride, then hand it back',
  ]);
  // The first chat app of the English page.
  await expect(steps.getByRole('listitem').first()).toContainText(
    'the bike you like on WhatsApp. We answer in English.',
  );
  await expectStamped(steps.getByRole('img', { name: /^We never keep your passport\./ }));
});

for (const locale of ['en', 'fr', 'vi'] as const) {
  test(`step 2's words stand clear of the chat card and the km post on /${locale}, however narrow the wide board`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`/${locale}`);
    await openStory(page);
    const card = page.locator('[data-story] figure', { has: page.locator('[data-from]') });
    await center(card);
    await page.evaluate(() => document.fonts.ready);
    for (const width of [1024, 1152, 1200, 1280, 1439]) {
      await page.setViewportSize({ width, height: 720 });
      const room = await card.evaluate((chat) => {
        const step = chat.closest('li')?.nextElementSibling;
        const words = step?.querySelector('h3')?.parentElement;
        const post = step?.querySelector('svg');
        if (!words || !post) return { card: Number.NaN, post: Number.NaN };
        const range = document.createRange();
        range.selectNodeContents(words);
        const lines = [...range.getClientRects()];
        // The card as drawn: turned about its middle, with the white ring its first shadow draws.
        const { rotate, boxShadow } = getComputedStyle(chat);
        const turn = (Number.parseFloat(rotate) * Math.PI) / 180;
        const ring = Number.parseFloat(/0px 0px 0px ([\d.]+)px/.exec(boxShadow)?.[1] ?? '');
        const box = chat.getBoundingClientRect();
        const middle = { x: box.left + box.width / 2, y: box.top + box.height / 2 };
        /** How far to the right of the card's end edge a point lies, along the turned card. */
        const pastEdge = (x: number, y: number) =>
          (x - middle.x) * Math.cos(turn) +
          (y - middle.y) * Math.sin(turn) -
          (chat as HTMLElement).offsetWidth / 2 -
          ring;
        return {
          card: Math.min(
            ...lines.flatMap(({ left, top, bottom }) => [
              pastEdge(left, top),
              pastEdge(left, bottom),
            ]),
          ),
          post: post.getBoundingClientRect().top - Math.max(...lines.map(({ bottom }) => bottom)),
        };
      });
      expect(room.card, `${width} px: from the card`).toBeGreaterThan(0);
      expect(room.post, `${width} px: above the post`).toBeGreaterThan(0);
    }
  });
}

test('frame 5 shows the guides as postcards, and leads to a guide', async ({ page }) => {
  // Content only: with motion a cover opens and drifts with the scroll.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const guides = await openFrame(page, 'guides');
  const postcard = (title: string) =>
    guides
      .getByRole('listitem')
      .filter({ has: page.getByRole('heading', { level: 3, name: title, exact: true }) });

  const media = postcard(SEED_MEDIA_GUIDE.title);
  await expect(media.getByRole('link')).toHaveAttribute(
    'href',
    `/en/guides/${SEED_MEDIA_GUIDE.slug}`,
  );
  await expect(media).toContainText(SEED_MEDIA_GUIDE.description);
  // No picture in its body: a postcard of words alone.
  await expect(media.locator('img')).toHaveCount(0);

  const guide = postcard(SEED_GUIDE.en.title);
  await expect(guide).toContainText(SEED_GUIDE.en.description);
  const cover = guide.locator('[data-front] img');
  await center(cover);
  await expect.poll(() => cover.evaluate(loaded)).toBe(true);

  await expect(guides.getByRole('link', { name: 'All travel guides' })).toHaveAttribute(
    'href',
    '/en/guides',
  );
  await guide.getByRole('link').click();
  await expect(page).toHaveURL(new RegExp(`/en/guides/${SEED_GUIDE.en.slug}$`));
});

test('frame 6 lists the prices on the receipt, the shop on the map, and leads to every price', async ({
  page,
  outside,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const prices = await openFrame(page, 'prices');
  // One group a model or a fee: its name, its day price, the longer plans'.
  const receipt = prices.locator('dl > div');
  await expect(receipt.filter({ hasText: evo.name })).toContainText('90.000 ₫ / day');
  await expect(receipt.filter({ hasText: evo.name })).toContainText('1.800.000 ₫');
  await expect(receipt.filter({ hasText: lead.name })).toContainText('120.000 ₫ / day');
  await expect(receipt.filter({ hasText: 'Delivery within 2 km' })).toContainText('FREE');
  await expect(receipt.filter({ hasText: 'Each km farther' })).toContainText('15.000 ₫');
  // The scroll is the guest's first act: the map loads once it is near.
  const map = prices.getByRole('figure');
  await center(map);
  // The nudge repeats: the map may not listen yet when the first one comes.
  await expect
    .poll(async () => {
      await page.mouse.wheel(0, 1);
      return outside.mapRequests.length;
    })
    .toBeGreaterThan(0);
  await expect(map.locator('iframe')).toBeVisible();
  await expect(prices.getByText('Free delivery within 2 km by road')).toBeVisible();
  await prices.getByRole('link', { name: 'All prices and delivery' }).click();
  await expect(page).toHaveURL(/\/en\/prices$/);
});

test('frame 7 names the bike that needs a licence, never the one that needs none', async ({
  page,
}) => {
  const licence = await openFrame(page, 'licence');
  // Other class A1 models may stand in the same sentence; the permit's follows in one paragraph.
  await expect(licence.getByText(lead.name)).toHaveText(
    / class A1 motorbike licence\. Visitors need an International Driving Permit/,
  );
  await expect(licence).not.toContainText(evo.name);
  await expect(licence).toContainText(
    'Visitors need an International Driving Permit under the 1968 Convention',
  );
  // The red stamp has a drawing for each screen, inside the image that says it: one shows.
  await expectStamped(
    licence.getByRole('img', { name: 'The 1968 permit is accepted in Vietnam', exact: true }),
    licence
      .getByRole('img', { name: 'The 1949 permit is not accepted in Vietnam', exact: true })
      .locator('[data-box-stamp]:visible'),
  );
});

test('a ring text of the story stays round when the page is searched before it shows', async ({
  page,
}) => {
  const licence = await openFrame(page, 'licence');
  // Reading `offsetParent` lays a frame out while it is still off screen, as find in page does.
  await page.locator('[data-story] textPath').evaluateAll((paths) => {
    for (const path of paths) void path.closest<HTMLElement>('div, span')?.offsetParent;
  });
  const stamp = licence.getByRole('img', { name: 'The 1968 permit is accepted in Vietnam' });
  await center(stamp);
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

test('frame 8 shows the Google rating, and leads to the reviews', async ({ page }) => {
  const rating = await openFrame(page, 'rating');
  const decal = rating.getByRole('img', { name: 'Rated 4.8 out of 5 on Google from 120 reviews' });
  await center(decal);
  // The score counts up once seen, then rests.
  await expect(decal.getByText('4.8', { exact: true })).toBeVisible();
  await expect(decal).toContainText('120 reviews');
  await expect(rating.getByRole('link', { name: 'Read the reviews on Google' })).toHaveAttribute(
    'href',
    TEST_REVIEW_URL,
  );
});

test('the score of frame 8 counts up in its place: no digit moves', async ({ page }) => {
  await keepRealFrames(page);
  await page.clock.install();
  await watchLayoutShift(page);
  const rating = await openFrame(page, 'rating');
  await page.evaluate(() => document.fonts.ready);
  // From here the test moves the page's clock itself: the count shows the same numbers on any machine.
  await page.clock.pauseAt(await page.evaluate((ahead) => Date.now() + ahead, CLOCK_AHEAD_MS));
  const score = rating.locator('[data-score]');
  await center(score);
  await expect(rating.locator('[data-reveal="seen"]').first()).toBeAttached();
  await twoRealFrames(page);
  const shiftBefore = await layoutShift(page);
  /** Each number the score shows, with the place where its first digit starts. */
  const places = new Map<string, number>();
  for (let at = 0; at <= RATING_COUNT_MS + 2 * COUNT_STEP_MS; at += COUNT_STEP_MS) {
    const [shown, start] = await score.evaluate((element): [string, number] => {
      const digits = document.createRange();
      digits.selectNodeContents(element);
      return [element.textContent, digits.getBoundingClientRect().left];
    });
    places.set(shown, start);
    await page.clock.runFor(COUNT_STEP_MS);
    // React draws the new number, and the browser reports what moved.
    await twoRealFrames(page);
  }
  // It has counted: from 0.0, over numbers that start with 1, 2 and 3, to the shop's score.
  expect([...places.keys()]).toEqual(
    expect.arrayContaining([
      '0.0',
      expect.stringMatching(/^1\.\d$/),
      expect.stringMatching(/^2\.\d$/),
      expect.stringMatching(/^3\.\d$/),
      '4.8',
    ]),
  );
  const starts = [...places.values()];
  expect(Math.max(...starts) - Math.min(...starts)).toBeLessThan(0.5);
  expect(await layoutShift(page)).toBe(shiftBefore);
});

test('frame 9 answers the first questions on their tickets, and leads to every question', async ({
  page,
}) => {
  const faq = await openFrame(page, 'faq');
  const tickets = faq.locator('details');
  await expect(tickets).toHaveCount(SEED_FAQ.questions.length);
  await center(tickets.nth(1));
  // Every question is in the page's outline, on a ticket open or not.
  await expect(faq.getByRole('heading', { level: 3 })).toHaveText(
    SEED_FAQ.questions.map(({ ask }) => ask),
  );
  const [first, second, third] = SEED_FAQ.questions.map(({ answer }) =>
    faq.getByText(answer, { exact: true }),
  ) as [Locator, Locator, Locator];
  await expect(first).toBeVisible();
  await expect(second).toBeHidden();
  await expect(third).toBeHidden();
  await tickets.nth(1).getByRole('heading', { level: 3 }).click();
  await expect(second).toBeVisible();
  // The first stays open beside it, until the keyboard closes it.
  await expect(first).toBeVisible();
  await tickets.nth(0).locator('summary').focus();
  await page.keyboard.press('Enter');
  await expect(first).toBeHidden();
  await faq.getByRole('link', { name: 'All questions' }).click();
  await expect(page).toHaveURL(/\/en\/faq$/);
});

test('the whole page reads down to its footer with one living photo, no layout shift and no error', async ({
  page,
  browserName,
}) => {
  const errors = watchErrors(page);
  await watchLayoutShift(page);
  await page.goto('/en');
  await scrollToIsland(page);
  await moveMouse(page);
  // Chromium always has WebGL: the island's living photo is at work before the story comes.
  if (browserName === 'chromium') {
    await expect(livingCanvases(page)).toHaveCount(1, { timeout: LIVING_TIMEOUT_MS });
  }
  // The load's own shifts are home-hero.spec's: the brand font, in after the first paint, may still
  // move a price of the hero by two pixels. From here on nothing may move.
  await page.evaluate(() => document.fonts.ready);
  await twoFrames(page);
  const shiftAtLoad = await layoutShift(page);
  // Spec §5.7.1: one WebGL canvas on the page, so none in the story, whose map draws without it.
  await readToFoot(page, async () => {
    expect(await livingCanvases(page).count()).toBeLessThanOrEqual(1);
  });
  await expect(page.locator('[data-story] canvas:not(figure canvas)')).toHaveCount(0);
  await expect(page.getByRole('contentinfo')).toBeInViewport();
  // The pictures of the story, lazy, have come into their boxes by now.
  const pictures = await page.locator('[data-story] img').all();
  expect(pictures.length).toBeGreaterThan(0);
  for (const picture of pictures) {
    await expect.poll(() => picture.evaluate(loaded)).toBe(true);
  }
  expect(await layoutShift(page)).toBe(shiftAtLoad);
  expect(errors).toEqual([]);
});

test('a reader who jumps to the foot with the End key finds the story, not the footer', async ({
  page,
}) => {
  // A screen shorter than the footer: at the foot the story's sentinel is already above it.
  await page.setViewportSize(SHORT_PHONE);
  // The same footer on a page without a story: on the home page, coming to it opens the story.
  await page.goto('/en/prices');
  const footer = page.getByRole('contentinfo');
  await footer.scrollIntoViewIfNeeded();
  await expect
    .poll(async () => (await footer.boundingBox())?.height ?? 0)
    .toBeGreaterThan(SHORT_PHONE.height);
  await page.goto('/en');
  await page.keyboard.press('End');
  await page.locator('[data-story]').waitFor({ state: 'attached' });
  // The story comes in where the footer stood, and the footer goes below the screen.
  await expect(storyFrame(page, 'steps')).toBeInViewport();
  await expect(page.getByRole('contentinfo')).not.toBeInViewport();
});

test('Back from a guide finds the story open, at the place the reader left', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const guides = await openFrame(page, 'guides');
  const postcard = guides.locator(`a[href$="/${SEED_GUIDE.en.slug}"]`);
  await center(postcard);
  await twoFrames(page);
  // The page's scroll, not the card's box: a card under the pointer turns flat, which moves it.
  const place = () => page.evaluate(() => window.scrollY);
  const left = await place();
  await postcard.click();
  await expect(page).toHaveURL(new RegExp(`/en/guides/${SEED_GUIDE.en.slug}$`));
  await page.goBack();
  await expect(page).toHaveURL(/\/en$/);
  await expect(postcard).toBeInViewport();
  await expect.poll(async () => Math.abs((await place()) - left)).toBeLessThanOrEqual(PLACE_SLACK);
});

test('with reduced motion every frame stands in its final state at once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/en');
  await openStory(page);
  // Read before any frame has been scrolled to: nothing waits to be seen.
  const story = page.locator('[data-story]');
  const reveals = await story
    .locator('[data-reveal]')
    .evaluateAll((objects) => objects.map((object) => object.getAttribute('data-reveal')));
  expect(reveals.length).toBeGreaterThan(0);
  expect([...new Set(reveals)]).toEqual(['still']);
  const opacities = await story
    .locator('[data-reveal] > svg, [data-receipt] p, [data-receipt] dt, [data-receipt] dd')
    .evaluateAll((objects) => objects.map((object) => getComputedStyle(object).opacity));
  expect(opacities.length).toBeGreaterThan(0);
  expect([...new Set(opacities)]).toEqual(['1']);
  await expect(story.locator('[data-receipt]')).toHaveCSS('clip-path', 'none');
  expect(await story.locator('[data-score]').textContent()).toBe('4.8');
  await expect(storyRoad(page)).toBeHidden();
  // Nor does any frame move once it is on screen.
  for (const frame of FRAMES) {
    const section = storyFrame(page, frame);
    await center(section);
    await twoFrames(page);
    expect(
      await section.evaluate((element) => element.getAnimations({ subtree: true }).length),
      frame,
    ).toBe(0);
  }
});

test('every frame has colours of its own in dark mode', async ({ page }) => {
  /** Of each frame: its title's colour, and the colour of the first thing it paints. */
  const coloursIn = async (colorScheme: 'light' | 'dark') => {
    await page.emulateMedia({ colorScheme });
    await page.goto('/en');
    await openStory(page);
    await expect(page.locator('html')).toHaveAttribute('data-mode', colorScheme);
    return Promise.all(
      FRAMES.map((frame) =>
        storyFrame(page, frame).evaluate((section) => {
          const transparent = 'rgba(0, 0, 0, 0)';
          const title = section.querySelector('h2');
          return {
            title: title && getComputedStyle(title).color,
            object: [...section.querySelectorAll('*')]
              .map((element) => getComputedStyle(element).backgroundColor)
              .find((colour) => colour !== transparent),
          };
        }),
      ),
    );
  };
  const light = await coloursIn('light');
  const dark = await coloursIn('dark');
  for (const [index, frame] of FRAMES.entries()) {
    expect(dark[index]?.title, `${frame}: title`).not.toBe(light[index]?.title);
    expect(dark[index]?.object, `${frame}: object`).not.toBe(light[index]?.object);
  }
});

test.describe('on a 375 px phone', () => {
  test.use({ viewport: PHONE });

  for (const locale of locales) {
    test(`the red stamp's words stay inside its frame on /${locale}`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(`/${locale}`);
      await openStory(page);
      const drawing = page.locator('[data-box-stamp]:visible');
      await center(drawing);
      await page.evaluate(() => document.fonts.ready);
      // The least room, in the drawing's units, between a line and the frame's inner edge.
      const room = await drawing.evaluate((svg: SVGSVGElement) => {
        const inner = [...svg.querySelectorAll('rect')].at(-1)?.getBBox();
        if (inner === undefined) return -1;
        const lines = [...svg.querySelectorAll('text')].map((line) => line.getBBox());
        return Math.min(
          ...lines.map((line) => line.x - inner.x),
          ...lines.map((line) => inner.x + inner.width - line.x - line.width),
        );
      });
      expect(room).toBeGreaterThan(2);
    });
  }

  test('a postcard title stops short of the postmark, whatever its words, on a narrower phone too', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/vi');
    await openStory(page);
    const card = page.locator('[data-story] li', { has: page.locator('[data-postmark]') }).first();
    await center(card);
    const title = card.getByRole('link');
    for (const width of [320, 360, 390, 430]) {
      await page.setViewportSize({ width, height: PHONE.height });
      for (const words of ['De My Khe aux montagnes de Marbre', 'Hoàixuânthượnghải']) {
        const room = await title.evaluate((link, text) => {
          link.textContent = text;
          const range = document.createRange();
          range.selectNodeContents(link);
          const end = Math.max(...[...range.getClientRects()].map(({ right }) => right));
          const mark = link.closest('li')?.querySelector('[data-postmark]');
          return (mark?.getBoundingClientRect().left ?? Number.NaN) - end;
        }, words);
        expect(room, `${width} px: ${words}`).toBeGreaterThanOrEqual(0);
      }
    }
  });

  for (const path of ['/en', '/vi']) {
    test(`${path} never scrolls sideways or cuts words off, down to its footer`, async ({
      page,
    }) => {
      await page.goto(path);
      await readToFoot(page, async () => {
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(PHONE.width);
      });
      // A frame clips what hangs over its sides, so words too wide for the phone scroll nothing.
      // The postcards alone may wait beside the screen: they are a row to swipe.
      const cutOff = await page.locator('[data-story]').evaluate((story) => {
        const inSwipeRow = (element: Element | null): boolean =>
          element !== null &&
          element !== story &&
          (getComputedStyle(element).overflowX === 'auto' || inSwipeRow(element.parentElement));
        return [...story.querySelectorAll('h2, h3, p, a, summary, dt, dd, li')]
          .filter((element) => element.checkVisibility() && !inSwipeRow(element))
          .filter((element) => {
            const { left, right } = element.getBoundingClientRect();
            return left < 0 || right > document.documentElement.clientWidth;
          })
          .map((element) => element.textContent);
      });
      expect(cutOff).toEqual([]);
    });
  }
});
