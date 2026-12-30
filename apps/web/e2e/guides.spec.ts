import AxeBuilder from '@axe-core/playwright';
import { chatLink } from '@motorent/contracts/chat';
import { previewResponseSchema } from '@motorent/contracts/articles';
import { publicArticleEntrySchema } from '@motorent/contracts/public-articles';
import { z } from 'zod';
import { expect, test } from './support/csp-test';
import { structuredData } from './support/structured-data';
import { SEED_FAQ, SEED_GUIDE, SEED_LAW_GUIDE, SEED_MEDIA_GUIDE } from './support/seed';
import { ownerApi } from './support/shop-api';
import en from '../messages/en.json' with { type: 'json' };

const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const GUIDE_PATH = `/en/guides/${SEED_GUIDE.en.slug}`;
const MEDIA_PATH = `/en/guides/${SEED_MEDIA_GUIDE.slug}`;

test('the guide page shows its title, photo and the shop price in the reader language', async ({
  page,
}) => {
  const response = await page.goto(GUIDE_PATH);
  expect(response?.status()).toBe(200);
  await expect(page.getByRole('heading', { level: 1, name: SEED_GUIDE.en.title })).toBeVisible();

  // The price is the shop's day price of the seed model, written the English way.
  await expect(page.getByText(`${SEED_GUIDE.en.intro}90.000 ₫.`)).toBeVisible();

  const photo = page.getByRole('img', { name: SEED_GUIDE.en.alt, exact: true });
  await expect(photo).toBeVisible();
  await expect
    .poll(() => photo.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0))
    .toBe(true);
  await expect(page.getByText(SEED_GUIDE.en.caption, { exact: true })).toBeVisible();

  // The Vietnamese page has its own slug, text and number format.
  await page.goto(`/vi/guides/${SEED_GUIDE.vi.slug}`);
  await expect(page.getByRole('heading', { level: 1, name: SEED_GUIDE.vi.title })).toBeVisible();
  await expect(page.getByText(/^Một ngày thuê e2e Evo giá 90\.000\s?₫\.$/)).toBeVisible();
});

const [ROUTE, LAST] = SEED_GUIDE.en.sections;
const CONTENTS = 'In this guide';

test('the contents list leads to each section, and marks the one being read', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(GUIDE_PATH);
  const contents = page.getByRole('navigation', { name: CONTENTS });
  const route = contents.getByRole('link', { name: ROUTE, exact: true });
  await expect(route).toHaveAttribute('aria-current', 'true');

  await route.click();
  const heading = page.getByRole('heading', { level: 2, name: ROUTE, exact: true });
  await expect(heading).toBeInViewport();
  await expect(page).toHaveURL(/#section-/);
  // It stays in view beside the text.
  await expect(contents.getByRole('paragraph')).toBeInViewport();

  const last = contents.getByRole('link', { name: LAST, exact: true });
  await last.click();
  await expect(last).toHaveAttribute('aria-current', 'true');
  await expect(route).not.toHaveAttribute('aria-current');
});

test.describe('a phone without JavaScript', () => {
  test.use({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false });

  test('opens the contents list and goes to a section', async ({ page }) => {
    await page.goto(GUIDE_PATH);
    const contents = page.getByRole('navigation', { name: CONTENTS });
    const link = contents.getByRole('link', { name: LAST, exact: true });
    await expect(link).toBeHidden();
    await contents.locator('summary').click();
    await link.click();
    await expect(page.getByRole('heading', { level: 2, name: LAST, exact: true })).toBeInViewport();
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  const { sections, stops, intro, mapLabel, title, description } = SEED_GUIDE.en;
  /** The words of each kind of page. A FAQ of up to ten questions has them all open. */
  const PAGES = [
    {
      path: '/en/guides',
      words: [SEED_GUIDE.en, SEED_MEDIA_GUIDE, SEED_LAW_GUIDE].flatMap((guide) => [
        guide.title,
        guide.description,
      ]),
    },
    { path: '/en/guides/topics/road-trips', words: [title, description] },
    {
      path: GUIDE_PATH,
      words: [title, description, intro, ...sections, ...stops.map(({ text }) => text), mapLabel],
    },
    {
      path: '/en/faq',
      words: [
        ...SEED_FAQ.groups,
        ...SEED_FAQ.questions.flatMap(({ ask, answer }) => [ask, answer]),
      ],
    },
  ];
  for (const { path, words } of PAGES) {
    test(`every word of ${path} is there to read`, async ({ page }) => {
      await page.goto(path);
      const main = page.getByRole('main');
      for (const text of words) {
        // The contents list and the list of questions say some of them once more.
        await expect(main.getByText(text).filter({ visible: true }).last(), text).toBeVisible();
      }
    });
  }
});

test('a numbered list is a road from stop to stop', async ({ page }) => {
  await page.goto(GUIDE_PATH);
  for (const { name, text } of SEED_GUIDE.en.stops) {
    const stop = page.getByRole('listitem').filter({ hasText: text });
    // The full stop that ended the name in the text is gone with the line of its own.
    await expect(stop.getByText(name, { exact: true })).toBeVisible();
  }
});

test('the structured data gives the day the page shows as the last change', async ({ page }) => {
  await page.goto(GUIDE_PATH);
  const updated = await page.locator('main time', { hasText: 'Updated' }).getAttribute('datetime');
  const post = z.object({
    '@type': z.literal('BlogPosting'),
    headline: z.string(),
    dateModified: z.string(),
  });
  const [found] = (await structuredData(page)).flatMap((data) => {
    const parsed = post.safeParse(data);
    return parsed.success ? [parsed.data] : [];
  });
  expect(found).toMatchObject({ headline: SEED_GUIDE.en.title, dateModified: updated });
});

test('a language the guide was not published in answers 404', async ({ page }) => {
  const response = await page.goto(`/ko/guides/${SEED_GUIDE.en.slug}`);
  expect(response?.status()).toBe(404);
});

test("another language's slug is not a page of this language", async ({ page }) => {
  const response = await page.goto(`/en/guides/${SEED_GUIDE.vi.slug}`);
  expect(response?.status()).toBe(404);
});

test('the guide list links to the guide', async ({ page }) => {
  await page.goto('/en/guides');
  await expect(page.getByRole('heading', { level: 1, name: 'Travel guides' })).toBeVisible();
  await page.getByRole('link', { name: SEED_GUIDE.en.title, exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`${GUIDE_PATH}$`));
});

test('the front page leads with a photo, and prints a guide without one on its topic’s colour', async ({
  page,
}) => {
  await page.goto('/en/guides');
  const stories = page.getByRole('main').getByRole('article');
  const storyOf = (title: string) =>
    stories.filter({ has: page.getByRole('heading', { name: title, exact: true }) });

  await expect(stories.first().getByRole('heading', { level: 2 })).toHaveText(SEED_GUIDE.en.title);
  const photo = stories.first().locator('img');
  await expect
    .poll(() => photo.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0))
    .toBe(true);
  for (const { title, slug } of [SEED_MEDIA_GUIDE, SEED_LAW_GUIDE]) {
    await expect(storyOf(title).locator('img')).toHaveCount(0);
    await expect(storyOf(title).getByRole('link', { name: title })).toHaveAttribute(
      'href',
      `/en/guides/${slug}`,
    );
  }

  // Under the title, a bar of the topics that have guides leads to the page of each.
  await page
    .getByRole('navigation', { name: 'Topics' })
    .getByRole('link', { name: /^Licence and law/ })
    .click();
  await expect(page).toHaveURL(/\/en\/guides\/topics\/licence-and-law$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Licence and law' })).toBeVisible();
  await expect(storyOf(SEED_LAW_GUIDE.title)).toBeVisible();
  await expect(storyOf(SEED_GUIDE.en.title)).toHaveCount(0);
});

test('the page of a topic links to its guides', async ({ page }) => {
  await page.goto('/en/guides/topics/road-trips');
  await expect(page.getByRole('heading', { level: 1, name: 'Road trips' })).toBeVisible();
  await page.getByRole('link', { name: SEED_GUIDE.en.title, exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`${GUIDE_PATH}$`));
});

test('the guide names its published languages for search engines, and no other', async ({
  page,
}) => {
  await page.goto(GUIDE_PATH);
  const links = page.locator('head link[rel="alternate"][hreflang]');
  await expect(links).toHaveCount(3);
  const alternates = await links.evaluateAll((elements) =>
    elements.map((element) => [
      element.getAttribute('hreflang'),
      new URL(element.getAttribute('href') ?? '').pathname,
    ]),
  );
  expect(Object.fromEntries(alternates)).toEqual({
    en: GUIDE_PATH,
    vi: `/vi/guides/${SEED_GUIDE.vi.slug}`,
    'x-default': GUIDE_PATH,
  });
});

test('the sitemap lists the guide in both of its languages', async ({ request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  expect(sitemap).toContain(`${GUIDE_PATH}</loc>`);
  expect(sitemap).toContain(`/vi/guides/${SEED_GUIDE.vi.slug}</loc>`);
  expect(sitemap).not.toContain(`/ko/guides/${SEED_GUIDE.en.slug}`);
});

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`${colorScheme} mode`, () => {
    test.use({ colorScheme });

    for (const path of ['/en/guides', GUIDE_PATH]) {
      test(`${path} has no WCAG 2.2 AA violation`, async ({ page }) => {
        await page.goto(path);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        const { violations } = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
        expect(
          violations.map(
            (violation) => `${violation.id}: ${violation.nodes.map((n) => n.target).join(' | ')}`,
          ),
        ).toEqual([]);
      });
    }
  });
}

test('a preview address from the api shows the draft with a banner and noindex', async ({
  page,
  context,
  browserName,
}) => {
  // Next marks its draft-mode cookie Secure, as it should on the HTTPS of production; WebKit does
  // not send a Secure cookie over the plain http of the local stack, so it never sees the draft.
  test.skip(browserName === 'webkit', 'WebKit drops the Secure draft-mode cookie over plain http');
  const api = await ownerApi();
  try {
    const listed = z
      .object({ data: z.array(publicArticleEntrySchema) })
      .parse(await (await api.get('/api/v1/public/articles?kind=GUIDE')).json());
    const entry = listed.data.find(
      (candidate) => candidate.locale === 'en' && candidate.slug === SEED_GUIDE.en.slug,
    );
    if (!entry) throw new Error('The seed guide is not on the web.');

    const response = await api.post(`/api/v1/articles/${entry.id}/translations/en/preview`);
    expect(response.ok()).toBe(true);
    const { url } = previewResponseSchema.parse(await response.json());
    expect(new URL(url).pathname).toBe('/api/preview');

    // The address points at the site (SITE_URL of the api), where the draft mode starts.
    await page.goto(url);
  } finally {
    await api.dispose();
  }
  await expect(page).toHaveURL(new RegExp(`${GUIDE_PATH}$`));
  const banner = page.getByRole('status').filter({ hasText: 'Draft preview' });
  await expect(banner).toBeVisible();
  await expect(page.getByRole('heading', { level: 1, name: SEED_GUIDE.en.title })).toBeVisible();
  // Weak on this stack: it runs with SITE_INDEXING=false, so every page is noindex. The rule that a
  // preview is noindex on an indexable site is checked by the page's unit test (guides/[slug]).
  await expect(page.locator('head meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  expect(JSON.stringify(await structuredData(page))).not.toContain('"BlogPosting"');
  const cookies = await context.cookies();
  expect(cookies.find((cookie) => cookie.name === 'motorent-preview')?.httpOnly).toBe(true);

  await banner.getByRole('link', { name: 'Exit preview' }).click();
  await expect(page).toHaveURL(new RegExp(`${GUIDE_PATH}$`));
  await expect(page.getByRole('status').filter({ hasText: 'Draft preview' })).toHaveCount(0);
});

test('plays a video in place', async ({ page }) => {
  await page.goto(MEDIA_PATH);
  // Nothing of YouTube's is on the page until the guest asks for it.
  await expect(page.locator('iframe')).toHaveCount(0);
  const player = page.locator('iframe');
  // A click before the page hydrates follows the link's real address, so click again until it plays.
  await expect(async () => {
    // A click before hydration left for YouTube (a stub here): come back before clicking again.
    if (!page.url().endsWith(MEDIA_PATH)) await page.goto(MEDIA_PATH);
    await page
      .getByRole('link', { name: `Play the video: ${SEED_MEDIA_GUIDE.videoTitle}`, exact: true })
      .click({ timeout: 2_000 });
    await expect(player).toHaveCount(1, { timeout: 2_000 });
  }).toPass();
  await expect(player).toHaveAttribute(
    'src',
    new RegExp(`^https://www\\.youtube-nocookie\\.com/embed/${SEED_MEDIA_GUIDE.videoId}`),
  );
  await expect(page).toHaveURL(new RegExp(`${MEDIA_PATH}$`));
});

test('has chat buttons in an article', async ({ page }) => {
  await page.goto(GUIDE_PATH);
  const group = page.getByRole('group', { name: 'Chat with the shop' });
  await expect(group).toBeVisible();
  await expect(group.getByRole('link', { name: 'WhatsApp' })).toHaveAttribute(
    'href',
    chatLink('WHATSAPP', '84905000111', en.chat.prefill) ?? '',
  );
});

test("shows an article's map with its label and the way to Google Maps", async ({ page }) => {
  await page.goto(GUIDE_PATH);
  const map = page.getByRole('figure').filter({ hasText: SEED_GUIDE.en.mapLabel });
  await expect(map).toBeVisible();
  await expect(map.getByRole('link', { name: 'Open in Google Maps' })).toHaveAttribute(
    'href',
    /google\.com\/maps/,
  );
});
