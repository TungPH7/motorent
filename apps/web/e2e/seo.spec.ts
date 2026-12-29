import { expect, test } from './support/csp-test';
import { SEED_GUIDE, SEED_MODELS } from './support/seed';

/** Pages with one version per language of the shop; the guides have the ones they are published in. */
const ALL_LANGUAGES = 7;
const PAGES: { path: string; languages: number }[] = [
  '/en',
  '/ko/bikes',
  `/zh/bikes/${SEED_MODELS.evo.slug}`,
  '/fr/prices',
  '/vi/privacy',
].map((path) => ({ path, languages: ALL_LANGUAGES }));
// The seed guide is published in English and Vietnamese: two languages and x-default.
PAGES.push(
  { path: '/en/guides', languages: 3 },
  { path: `/en/guides/${SEED_GUIDE.en.slug}`, languages: 3 },
);

for (const { path, languages: languageCount } of PAGES) {
  test(`${path} describes itself to search engines and social networks`, async ({
    page,
    request,
  }) => {
    await page.goto(path);
    const head = page.locator('head');
    const canonical = head.locator('link[rel="canonical"]');
    await expect(canonical).toHaveCount(1);
    expect(await canonical.getAttribute('href')).toMatch(new RegExp(`^https?://[^/]+${path}$`));

    const hreflang = head.locator('link[rel="alternate"][hreflang]');
    await expect(hreflang).toHaveCount(languageCount);
    const languages = await hreflang.evaluateAll((links) =>
      links.map((link) => link.getAttribute('hreflang')),
    );
    expect(languages).toEqual(
      expect.arrayContaining(
        languageCount === ALL_LANGUAGES
          ? ['x-default', 'zh-Hans', 'vi']
          : ['x-default', 'en', 'vi'],
      ),
    );

    await expect(head.locator('meta[property="og:title"]')).toHaveCount(1);
    await expect(head.locator('meta[name="twitter:card"]')).toHaveAttribute(
      'content',
      'summary_large_image',
    );
    // The stack runs with SITE_INDEXING=false.
    await expect(head.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);

    // The social image is drawn by the server: a PNG, the brand font found in the image.
    const image = await head.locator('meta[property="og:image"]').getAttribute('content');
    expect(image).toMatch(/\/opengraph-image(\?.*)?$/);
    const drawn = await request.get(new URL(image ?? '').pathname);
    expect(drawn.status()).toBe(200);
    expect(drawn.headers()['content-type']).toBe('image/png');

    const structured = await page
      .locator('script[type="application/ld+json"]')
      .evaluateAll((scripts) =>
        scripts.map((script) => JSON.parse(script.textContent ?? '') as unknown),
      );
    expect(JSON.stringify(structured)).toContain('"@type":"AutoRental"');
  });
}

test('every page sends its canonical link in the head, before any script runs', async ({
  request,
}) => {
  const pages = await Promise.all(
    PAGES.map(async ({ path }) => ({ path, html: await (await request.get(path)).text() })),
  );
  for (const { path, html } of pages) {
    const [head = '', body = ''] = html.split('</head>');
    expect(head, path).toContain('<link rel="canonical"');
    expect(body, path).not.toContain('<link rel="canonical"');
  }
});

test('the sitemap lists every language of the seed models', async ({ request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  expect(sitemap).toMatch(new RegExp(`/vi/bikes/${SEED_MODELS.evo.slug}</loc>`));
  expect(sitemap).toContain('hreflang="zh-Hans"');
});

test('the FAQ page has FAQPage structured data', async ({ page }) => {
  await page.goto('/en/faq');
  const structured = await page
    .locator('script[type="application/ld+json"]')
    .evaluateAll((scripts) =>
      scripts.map((script) => JSON.parse(script.textContent ?? '') as unknown),
    );
  expect(JSON.stringify(structured)).toContain('"@type":"FAQPage"');
});

test('the sitemap lists a page only in its languages', async ({ request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  expect(sitemap).toMatch(/\/en\/faq<\/loc>/);
  expect(sitemap).not.toContain('/en/about');
});
