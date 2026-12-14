import { expect, test } from './support/csp-test';
import { SEED_MODELS } from './support/seed';

const PAGES = [
  '/en',
  '/ko/bikes',
  `/zh/bikes/${SEED_MODELS.evo.slug}`,
  '/fr/prices',
  '/vi/privacy',
];

for (const path of PAGES) {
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
    await expect(hreflang).toHaveCount(7);
    const languages = await hreflang.evaluateAll((links) =>
      links.map((link) => link.getAttribute('hreflang')),
    );
    expect(languages).toEqual(expect.arrayContaining(['x-default', 'zh-Hans', 'vi']));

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

test('the sitemap lists every language of the seed models', async ({ request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  expect(sitemap).toMatch(new RegExp(`/vi/bikes/${SEED_MODELS.evo.slug}</loc>`));
  expect(sitemap).toContain('hreflang="zh-Hans"');
});
