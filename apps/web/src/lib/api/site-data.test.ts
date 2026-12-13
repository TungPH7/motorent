// @vitest-environment node
import { HttpResponse, http } from 'msw';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { server } from '~/testing/msw/server';
import { apiUrl, bikeModelFixture, siteFixture } from '~/testing/msw/public-api';

// Next's data cache needs a running server; here every call reads through.
vi.mock('next/cache', () => ({
  unstable_cache: <T extends (...args: never[]) => unknown>(fn: T) => fn,
}));

beforeEach(() => {
  vi.resetModules();
});

const load = () => import('./site-data');

describe('site data', () => {
  it('falls back to a safe site, with no chat buttons, before any good answer', async () => {
    server.use(http.get(apiUrl('/site'), () => HttpResponse.error()));
    const { getSite, SAFE_SITE } = await load();
    const site = await getSite();
    expect(site).toBe(SAFE_SITE);
    expect(site.chatChannels).toEqual([]);
    expect(site.shopName).toBe('');
  });

  it('serves the site and the bike models the api gives', async () => {
    server.use(
      http.get(apiUrl('/site'), () => HttpResponse.json(siteFixture())),
      http.get(apiUrl('/bike-models'), () => HttpResponse.json({ data: [bikeModelFixture()] })),
    );
    const { getBikeModels, getSite } = await load();
    await expect(getSite()).resolves.toMatchObject({ shortName: 'Tiệm Thử' });
    await expect(getBikeModels()).resolves.toMatchObject([{ slug: 'honda-lead' }]);
  });
});
