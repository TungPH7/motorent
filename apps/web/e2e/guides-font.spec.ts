import type { Page } from '@playwright/test';
import en from '../messages/en.json' with { type: 'json' };
import fr from '../messages/fr.json' with { type: 'json' };
import ja from '../messages/ja.json' with { type: 'json' };
import ko from '../messages/ko.json' with { type: 'json' };
import vi from '../messages/vi.json' with { type: 'json' };
import zh from '../messages/zh.json' with { type: 'json' };
import { giantTitleStyle } from '../src/features/articles/components/paper/giant-title-style';
import { expect, test } from './support/csp-test';
import { countTextLines } from './support/drawn-lines';
import { layoutShift, watchLayoutShift } from './support/layout-shift';
import { SEED_GUIDE } from './support/seed';

/**
 * The newspaper's stand-in faces (paper-tokens.module.css): on a slow line the brand face comes in
 * after the first paint, and no headline may take another line then. Only Chromium reports shifts.
 */
test.skip(({ browserName }) => browserName !== 'chromium', 'Only Chromium reports layout shifts.');

const PATHS = [
  '/en/guides',
  '/en/guides/topics/road-trips',
  `/en/guides/${SEED_GUIDE.en.slug}`,
  '/en/faq',
];
const VIEWPORTS = [
  { width: 390, height: 844 },
  { width: 1440, height: 900 },
];
/** The most a page may move (spec §4.1). */
const MOST_SHIFT = 0.001;

/** Keeps the brand face back; what it returns lets it in and waits until it is there. */
async function holdFonts(page: Page): Promise<() => Promise<void>> {
  let open = () => {};
  const held = new Promise<void>((resolve) => {
    open = resolve;
  });
  await page.route(/\.woff2/, async (route) => {
    await held;
    await route.continue();
  });
  return async () => {
    open();
    await expect
      .poll(() =>
        page.evaluate(() =>
          [...document.fonts].some(
            ({ family, status }) => family.includes('brandLatin') && status === 'loaded',
          ),
        ),
      )
      .toBe(true);
    await page.evaluate(() => document.fonts.ready);
  };
}

/** Every headline of the page with its height. */
const headlines = (page: Page) =>
  page
    .getByRole('main')
    .getByRole('heading')
    .evaluateAll((all) =>
      all.map((one) => [one.textContent, Math.round(one.getBoundingClientRect().height)]),
    );

for (const viewport of VIEWPORTS) {
  for (const path of PATHS) {
    test(`${path} keeps its lines when the brand face comes late, ${viewport.width} px wide`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      let release = () => {};
      const held = new Promise<void>((resolve) => {
        release = resolve;
      });
      await page.route(/\.woff2/, async (route) => {
        await held;
        await route.continue();
      });
      await watchLayoutShift(page);
      await page.goto(path, { waitUntil: 'domcontentloaded' });
      const title = page.getByRole('heading', { level: 1 });
      await expect(title).toBeVisible();
      const before = await headlines(page);
      expect(before.length).toBeGreaterThan(1);

      release();
      // The stack names the brand face as the font loader does: with another name, the device's
      // heavy face would stay for good.
      const family = await title.evaluate((heading) => getComputedStyle(heading).fontFamily);
      expect(family).toContain('brandLatin');
      await expect
        .poll(() =>
          page.evaluate(() =>
            [...document.fonts].some(
              ({ family: name, status }) =>
                name.replaceAll(/["']/g, '') === 'brandLatin' && status === 'loaded',
            ),
          ),
        )
        .toBe(true);
      await page.evaluate(() => document.fonts.ready);
      expect(await headlines(page)).toEqual(before);
      expect(await layoutShift(page)).toBeLessThanOrEqual(MOST_SHIFT);
    });
  }
}

/** Where the content of each page starts: what stands above it is the first thing a guest reads. */
const CONTENT = [
  { path: '/en/guides', below: 'main article > div' },
  { path: '/en/guides/topics/road-trips', below: 'main article' },
  { path: `/en/guides/${SEED_GUIDE.en.slug}`, below: 'main article > :nth-child(2)' },
  { path: '/en/faq', below: 'main section' },
];
const PHONE_WIDTHS = Array.from({ length: 41 }, (_, step) => 360 + 2 * step);

for (const { path, below } of CONTENT) {
  // Each text has its own few widths where one face needs a line more than the other: a check at
  // one or two widths sees none of them.
  test(`the words over ${path} take the same room in both faces on every phone`, async ({
    page,
  }) => {
    const release = await holdFonts(page);
    await page.goto(path, { waitUntil: 'domcontentloaded' });
    const content = page.locator(below).first();
    await expect(content).toBeAttached();
    const starts = async () => {
      const tops: Record<number, number> = {};
      for (const width of PHONE_WIDTHS) {
        await page.setViewportSize({ width, height: 844 });
        tops[width] = await content.evaluate((node) =>
          Math.round(node.getBoundingClientRect().top + window.scrollY),
        );
      }
      return tops;
    };
    const before = await starts();
    await release();
    expect(await starts()).toEqual(before);
  });
}

const MESSAGES = { en, ko, fr, zh, ja, vi };
/** The giant titles of the paper pages, in every language, each on a page that sets it its way. */
const GIANT = [
  { path: '/en/guides', titles: ({ guides }: typeof en) => [guides.title] },
  {
    path: '/en/guides/topics/road-trips',
    titles: ({ guides }: typeof en) => Object.values(guides.topics).map(({ name }) => name),
  },
  { path: '/en/faq', titles: ({ faq }: typeof en) => [faq.title] },
];
const WIDE_WIDTHS = [768, 1024, 1280, 1440, 1600];

for (const { path, titles } of GIANT) {
  test(`the giant title of ${path} is as tall as its lines, the same in both faces, in every language`, async ({
    page,
  }) => {
    await countTextLines(page);
    const all = Object.entries(MESSAGES).flatMap(([lang, messages]) =>
      titles(messages).map((title) => ({ lang, title, style: giantTitleStyle(title) })),
    );
    const release = await holdFonts(page);
    await page.goto(path, { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const measure = async () => {
      const rows: Record<string, string> = {};
      for (const width of [...PHONE_WIDTHS, ...WIDE_WIDTHS]) {
        await page.setViewportSize({ width, height: 900 });
        const lines = await page.evaluate((list) => {
          const heading = document.querySelector('main h1');
          if (heading === null) return [];
          return list.map(({ lang, title, style }) => {
            document.documentElement.lang = lang;
            // With a twin that holds its room (steady.tsx) the title would stand in both.
            const held = heading.querySelector<HTMLElement>('[data-words]');
            held?.setAttribute('data-words', title);
            (held?.firstElementChild ?? heading).textContent = title;
            for (const [name, value] of Object.entries(style))
              (heading as HTMLElement).style.setProperty(name, String(value));
            return window.__textLines?.(heading);
          });
        }, all);
        lines.forEach((count, index) => {
          rows[`${width} ${all[index]?.title}`] = `${count?.drawn} drawn, ${count?.held} held`;
        });
      }
      return rows;
    };
    const before = await measure();
    await release();
    const after = await measure();
    expect(after).toEqual(before);
    const wrong = Object.entries(after).filter(([place, lines]) => {
      const drawn = parseInt(lines, 10);
      // A wide sheet sets it on one line.
      const isWide = parseInt(place, 10) >= 1024;
      return lines !== `${drawn} drawn, ${drawn} held` || (isWide && drawn !== 1);
    });
    expect(wrong).toEqual([]);
  });
}

for (const viewport of VIEWPORTS) {
  for (const path of PATHS) {
    test(`no headline of ${path} holds an empty line, ${viewport.width} px wide`, async ({
      page,
    }) => {
      await countTextLines(page);
      await page.setViewportSize(viewport);
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      const headings = page.getByRole('main').getByRole('heading');
      expect(await headings.count()).toBeGreaterThan(1);
      const empty = await headings.evaluateAll((all) =>
        all.flatMap((heading) => {
          const lines = window.__textLines?.(heading);
          return lines?.held === lines?.drawn
            ? []
            : [`${heading.textContent}: ${lines?.drawn} drawn, ${lines?.held} held`];
        }),
      );
      expect(empty).toEqual([]);
    });
  }
}

/** Phones and wide sheets keep a headline's column in step with its size. The widths between, where
 * the size shrinks back while the column grows, are not checked here. */
const HEADLINE_WIDTHS = [...PHONE_WIDTHS, 1024, 1280, 1440, 1600];

for (const path of PATHS) {
  test(`every headline of ${path} has the same lines in both faces, on phones and wide sheets`, async ({
    page,
  }) => {
    await countTextLines(page);
    const release = await holdFonts(page);
    await page.goto(path, { waitUntil: 'domcontentloaded' });
    const headings = page.getByRole('main').getByRole('heading');
    await expect(headings.first()).toBeVisible();
    expect(await headings.count()).toBeGreaterThan(1);
    const measure = async () => {
      const rows: string[] = [];
      for (const width of HEADLINE_WIDTHS) {
        await page.setViewportSize({ width, height: 900 });
        const lines = await headings.evaluateAll((all) =>
          all.map((heading) => `${heading.textContent}: ${window.__textLines?.(heading).drawn}`),
        );
        rows.push(...lines.map((line) => `${width} ${line}`));
      }
      return rows;
    };
    const before = await measure();
    await release();
    expect(await measure()).toEqual(before);
  });
}

test('a headline changes its size little by little from a phone to a wide sheet', async ({
  page,
}) => {
  await page.goto('/en/guides');
  const headline = page.locator('main article').first().getByRole('heading');
  const sizes: number[] = [];
  for (let width = 380; width <= 1020; width += 4) {
    await page.setViewportSize({ width, height: 900 });
    sizes.push(await headline.evaluate((node) => parseFloat(getComputedStyle(node).fontSize)));
  }
  const steps = sizes.slice(1).map((size, index) => Math.abs(size / (sizes[index] ?? 0) - 1));
  expect(Math.max(...steps)).toBeLessThan(0.02);
});
