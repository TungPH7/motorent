import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import { expect, test } from './support/csp-test';

/**
 * The brand font's Vietnamese face (config/fonts.ts): preloaded where the first screen draws its
 * letters, and not asked for anywhere else. Read in Chromium, as the page's load is.
 */
test.skip(({ browserName }) => browserName !== 'chromium', 'Checked once, in Chromium.');
// A trace takes a snapshot of the page after each step, and lays out the closed language list for
// it: its "Tiếng Việt", which no guest sees yet, then asks for the face. So this file runs untraced.
test.use({ trace: 'off' });

const FACE = /google-sans-flex-vietnamese[^"'>\s]*\.woff2/;
const FONTS_CSS = readFileSync(join(__dirname, '../src/styles/fonts.css'), 'utf8');
/** The face's unicode-range: "U+0102-0103, U+0110-0111, …". */
const FACE_RANGE = /unicode-range:([^;]*);/.exec(FONTS_CSS)?.[1] ?? '';
/** A letter the face draws: the range as a set of characters. */
const FACE_LETTER = new RegExp(
  `[${FACE_RANGE.replaceAll(/[\s,]|U\+/g, ' ')
    .replaceAll(/[0-9A-F]+/g, String.raw`\u{$&}`)
    .replaceAll(' ', '')}]`,
  'u',
);

/** The bikes' names, as the English price table lists them: read without opening it in the tab. */
async function bikeNames(page: Page): Promise<string[]> {
  const prices = await page.request.get('/en/prices');
  expect(prices.ok()).toBe(true);
  return page.evaluate(
    (html) =>
      [
        ...new DOMParser().parseFromString(html, 'text/html').querySelectorAll('main tbody th a'),
      ].map((link) => link.textContent),
    await prices.text(),
  );
}

/** The texts a guest sees on the first screen, without the names the shop typed. */
async function firstScreenTexts(page: Page, names: readonly string[]): Promise<string[]> {
  const texts = await page.evaluate(() => {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const seen: string[] = [];
    for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
      const text = node.textContent?.trim() ?? '';
      // A closed menu's words are not drawn: measured, they would be laid out and ask for the face.
      if (text === '' || !node.parentElement?.checkVisibility()) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      const { top, bottom } = range.getBoundingClientRect();
      if (bottom > 0 && top < window.innerHeight) seen.push(text);
    }
    return seen;
  });
  return texts.map((text) =>
    names.reduce((rest, name) => (name === '' ? rest : rest.replaceAll(name, '')), text),
  );
}

/** How long the page stands after its load before the test looks. */
const SETTLE_MS = 1_000;

test('the Vietnamese face loads ahead where the first screen draws its letters, and only there', async ({
  page,
}) => {
  let asked = 0;
  page.on('request', (sent) => {
    if (FACE.test(sent.url())) asked += 1;
  });
  // English first: once a tab holds the face, Chromium takes it from its cache on every page.
  for (const path of ['/en', '/en/prices', '/vi']) {
    asked = 0;
    const response = await page.goto(path, { waitUntil: 'load' });
    const head = (await response?.text())?.split('</head>')[0] ?? '';
    const ahead = FACE.test(`${response?.headers().link ?? ''} ${head}`);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(SETTLE_MS);
    // In English the shop's name in the header alone may have such a letter (the test shop's has).
    // The dong sign is not in the file, on a device without the fonts that draw it either.
    const name = await page.getByRole('banner').getByRole('link', { name: /, / }).textContent();
    const drawn = path === '/vi' || FACE_LETTER.test(name ?? '');
    expect(ahead, `${path}: preloaded`).toBe(drawn);
    expect(asked, `${path}: requests`).toBe(drawn ? 1 : 0);
    // Whatever the shop and its bikes are called, no other word of the first screen may need the
    // face unless the page preloads it for its language.
    const texts = await firstScreenTexts(page, [name?.trim() ?? '', ...(await bikeNames(page))]);
    expect(texts.length, `${path}: texts read`).toBeGreaterThan(3);
    const needing = texts.filter((text) => FACE_LETTER.test(text));
    if (path === '/vi') expect(needing).not.toEqual([]);
    else expect(needing, `${path}: words that need the face`).toEqual([]);
  }
});
