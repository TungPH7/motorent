import { expect, test } from '@playwright/test';

// After a deploy, a phone must fetch the new index.html (never a cached one pointing at chunks that are
// gone), and a chunk that is gone must be a 404, not index.html cached for a year as a script.
test.describe('caching across deploys', () => {
  for (const path of ['/', '/users', '/index.html']) {
    test(`${path} is revalidated on every visit`, async ({ request }) => {
      const res = await request.get(path);
      expect(res.status()).toBe(200);
      expect(res.headers()['cache-control']).toBe('no-cache');
    });
  }

  test('hashed assets are cached for a year', async ({ request }) => {
    const html = await (await request.get('/')).text();
    const script = /src="(\/assets\/[^"]+\.js)"/.exec(html)?.[1];
    expect(script).toBeDefined();
    const res = await request.get(script ?? '');
    expect(res.status()).toBe(200);
    expect(res.headers()['cache-control']).toBe('public, max-age=31536000, immutable');
  });

  test('a chunk from an older build is a 404, not the app shell', async ({ request }) => {
    const res = await request.get('/assets/index-0ld8uild.js');
    expect(res.status()).toBe(404);
    expect(res.headers()['cache-control'] ?? '').not.toContain('immutable');
  });
});
