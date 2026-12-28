import { expect, test } from './support/csp-test';

/**
 * The dark card at the foot of every page (board StoryC). Prices is a short page with no island or
 * story, so the footer is all there is to look at.
 */
const PHONE = { width: 390, height: 844 };

test('opens its language menu whole, above the last line, and changes the language', async ({
  page,
}) => {
  await page.goto('/en/prices');
  const footer = page.getByRole('contentinfo');
  await footer.scrollIntoViewIfNeeded();
  const button = footer.getByText('EN · Language');
  await button.click();
  const links = footer.getByRole('list', { name: 'Choose a language' }).getByRole('link');
  await expect(links).toHaveCount(6);
  // Nothing cuts the menu off or lies over it: each language is what a pointer meets there.
  for (const link of await links.all()) {
    const met = await link.evaluate((element) => {
      const box = element.getBoundingClientRect();
      const at = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
      return at === element;
    });
    expect(met).toBe(true);
  }
  await links.filter({ hasText: 'Tiếng Việt' }).click();
  await expect(page).toHaveURL(/\/vi\/prices$/);
});

test('shows the keyboard where it is on the chat button, in the card’s own ink', async ({
  page,
}) => {
  await page.goto('/en/prices');
  const footer = page.getByRole('contentinfo');
  await footer.scrollIntoViewIfNeeded();
  const button = footer.locator('[data-app]');
  // As in a shop whose first app is KakaoTalk: its own ink, nearly black, would not show on the card.
  await button.evaluate((element) => {
    element.style.setProperty('--app-ink', 'var(--color-app-kakaotalk-ink)');
  });
  // A key first: the browser rings a focus that follows one.
  await page.keyboard.press('Tab');
  await button.focus();
  const [ring, ownInk] = await button.evaluate((element) => {
    const { outlineColor, outlineStyle, color } = getComputedStyle(element);
    return [`${outlineStyle} ${outlineColor}`, color];
  });
  const cardInk = await footer
    .locator(':scope > div')
    .evaluate((card) => getComputedStyle(card).color);
  expect(cardInk).not.toBe(ownInk);
  expect(ring).toBe(`solid ${cardInk}`);
});

test('is a card inside the page on a phone, with its links large enough for a finger', async ({
  page,
}) => {
  await page.setViewportSize(PHONE);
  await page.goto('/en/prices');
  const footer = page.getByRole('contentinfo');
  await footer.scrollIntoViewIfNeeded();
  await expect(footer.getByRole('link', { name: 'Privacy' })).toBeVisible();
  // WCAG 2.5.8: at least 24 px high.
  for (const link of await footer.getByRole('link').filter({ visible: true }).all()) {
    expect((await link.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(24);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(PHONE.width);
});
