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
    const name = await page.getByRole('banner').getByRole('link', { name: /, / }).innerText();
    const drawn = path === '/vi' || /[\u0102-\u01b0\u1ea0-\u1ef9]/.test(name);
    expect(ahead, `${path}: preloaded`).toBe(drawn);
    expect(asked, `${path}: requests`).toBe(drawn ? 1 : 0);
  }
});
