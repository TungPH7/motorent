import type { APIRequestContext, Page } from '@playwright/test';
import {
  DOCUMENT_MARGIN_BYTES,
  DOCUMENT_TWO_TRIPS_BYTES,
  STORY_TOKEN_PREFIX,
} from '../src/lib/perf/stylesheet-round-trips';
import { expect, test } from './support/csp-test';
import { openStory, STORY_TITLES, storyRoad } from './support/home-page';
import { layoutShift, watchLayoutShift } from './support/layout-shift';
import { motionEvents, watchMotionEvents } from './support/motion-events';

/**
 * The home page's load (spec §5.7.4, plan 5c, ruling P-10): the story below the islands is not in
 * the server's HTML and mounts only once its sentinel nears the viewport, so the page loads with
 * the hero's and the islands' stylesheets alone, Lighthouse's first screens never mount it, and
 * the document stays within two round trips of slow 4G. Read in Chromium only: the raw HTML is the
 * same for every browser, and only Chromium reports layout shifts and transfer sizes as
 * Lighthouse sees them.
 */
test.skip(({ browserName }) => browserName !== 'chromium', 'Checked once, in Chromium.');

/** Lighthouse 13's emulated phone (core/config/constants.js, MOTOG4_USERAGENT). */
const LIGHTHOUSE_MOBILE_UA =
  'Mozilla/5.0 (Linux; Android 11; moto g power (2022)) AppleWebKit/537.36 (KHTML, like Gecko) ' +
  'Chrome/136.0.0.0 Mobile Safari/537.36';
/** The first screens of Lighthouse's phone and desktop. */
const LIGHTHOUSE_VIEWPORTS = [
  { width: 412, height: 823 },
  { width: 1350, height: 940 },
];
/** How long the page stands after load and network idle before the test looks. */
const SETTLE_MS = 1_000;

/** The stylesheets a piece of HTML links or names (the RSC payload names them too). */
const stylesheetsIn = (html: string) => [
  ...new Set([...html.matchAll(/\/_next\/static\/[^"'\s]+\.css/g)].map(([href]) => href)),
];

async function holdsStoryTokens(request: APIRequestContext, href: string) {
  return (await (await request.get(href)).text()).includes(STORY_TOKEN_PREFIX);
}

async function homeHtml(request: APIRequestContext, userAgent?: string) {
  const response = await request.get(
    '/en',
    userAgent ? { headers: { 'user-agent': userAgent } } : {},
  );
  expect(response.ok()).toBe(true);
  const html = await response.text();
  const end = html.indexOf('</head>');
  expect(end).toBeGreaterThan(0);
  return { head: html.slice(0, end), html };
}

/** Every stylesheet the page requests from now on. */
function stylesheetRequests(page: Page): string[] {
  const urls: string[] = [];
  page.on('request', (request) => {
    if (request.resourceType() === 'stylesheet') urls.push(new URL(request.url()).pathname);
  });
  return urls;
}

test("the head links only the first paint's stylesheets", async ({ request }) => {
  for (const userAgent of [LIGHTHOUSE_MOBILE_UA, undefined]) {
    const { head, html } = await homeHtml(request, userAgent);
    const links = [...head.matchAll(/<link[^>]*rel="stylesheet"[^>]*>/g)].map(([link]) => link);
    expect(links.length).toBeGreaterThan(0);
    // A lazy module's stylesheet that React hoisted into the head would block the first paint.
    expect(links.filter((link) => link.includes('data-precedence="dynamic"'))).toEqual([]);
    for (const href of stylesheetsIn(html)) {
      expect(await holdsStoryTokens(request, href), href).toBe(false);
    }
  }
});

test("the story is not in the server HTML, and has every frame's title once opened", async ({
  page,
  request,
}) => {
  const titles = Object.values(STORY_TITLES);
  const { html } = await homeHtml(request, LIGHTHOUSE_MOBILE_UA);
  expect(html).toContain('data-story-gate');
  expect(html).not.toMatch(/\sdata-story=/);
  // The words wait in the page's payload, a script; none of them is markup.
  const markup = html.replace(/<script\b[^>]*>.*?<\/script>/gs, '');
  for (const title of titles) {
    expect(html, title).toContain(title);
    expect(markup, title).not.toContain(title);
  }
  await page.goto('/en');
  await openStory(page);
  await expect(page.locator('[data-story] h2')).toHaveText(titles);
});

test("the story waits below Lighthouse's viewports", async ({ page, request }) => {
  const requested = stylesheetRequests(page);
  for (const viewport of LIGHTHOUSE_VIEWPORTS) {
    await page.setViewportSize(viewport);
    await page.goto('/en', { waitUntil: 'load' });
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(SETTLE_MS);
    await expect(page.locator('[data-story]'), `${viewport.width} px`).toHaveCount(0);
  }
  expect(requested.length).toBeGreaterThan(0);
  for (const href of new Set(requested)) {
    expect(await holdsStoryTokens(request, href), href).toBe(false);
  }
});

test('the Vietnamese face loads ahead on Vietnamese pages alone', async ({ page, request }) => {
  const FACE = /google-sans-flex-vietnamese[^"'>\s]*\.woff2/;
  const vi = await request.get('/vi');
  const hints = `${vi.headers().link ?? ''} ${(await vi.text()).split('</head>')[0] ?? ''}`;
  expect(hints).toMatch(FACE);
  // The English first screen has none of its letters, and the dong sign is not in the file: the
  // page never asks for it, on a device without the fonts that draw the sign either.
  const asked: string[] = [];
  page.on('request', (sent) => {
    if (FACE.test(sent.url())) asked.push(sent.url());
  });
  for (const path of ['/en', '/en/prices']) {
    await page.goto(path, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(SETTLE_MS);
  }
  expect(asked).toEqual([]);
});

test('the animations of the load never reach React', async ({ page }) => {
  await watchMotionEvents(page);
  await page.goto('/en', { waitUntil: 'load' });
  // The hero's card rises in and the island starts to float: their events do fire...
  await expect.poll(async () => (await motionEvents(page)).atWindow).toBeGreaterThan(0);
  await page.waitForTimeout(SETTLE_MS);
  // ...and stop at the window, above the root React listens on.
  expect((await motionEvents(page)).atDocument).toEqual([]);
});

test('the home document fits two round trips', async ({ page }) => {
  for (const path of ['/en', '/vi']) {
    await page.goto(path);
    const transferSize = await page.evaluate(
      () =>
        (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)
          ?.transferSize ?? 0,
    );
    expect(transferSize, path).toBeGreaterThan(0);
    expect(transferSize, path).toBeLessThanOrEqual(
      DOCUMENT_TWO_TRIPS_BYTES - DOCUMENT_MARGIN_BYTES,
    );
  }
});

test('the story opens with its styles near the viewport', async ({ page }) => {
  await watchLayoutShift(page);
  await page.goto('/en', { waitUntil: 'load' });
  await openStory(page);
  const story = page.locator('[data-story]');
  expect(
    await story.evaluate((root) => getComputedStyle(root).getPropertyValue('--story-color-track')),
  ).not.toBe('');
  const road = storyRoad(page);
  await expect(road).toHaveCSS('position', 'fixed');
  // Chromium with motion allowed ties the road to the scroll, so it is on show.
  await expect(road).not.toHaveCSS('display', 'none');
  expect(await layoutShift(page)).toBe(0);
});
