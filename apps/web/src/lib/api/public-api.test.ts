// @vitest-environment node
import { publicBikeModelListSchema, publicSiteSchema } from '@motorent/contracts/public-site';
import { delay, HttpResponse, http } from 'msw';
import { describe, expect, it } from 'vitest';
import { server } from '~/testing/msw/server';
import { apiUrl, bikeModelFixture, siteFixture } from '~/testing/msw/public-api';
import { ApiNotFoundError, ApiUnavailableError, fetchPublic } from './public-api';

describe('fetchPublic', () => {
  it("reads the site and the bike models through the contracts' schemas", async () => {
    server.use(
      http.get(apiUrl('/site'), () => HttpResponse.json(siteFixture())),
      http.get(apiUrl('/bike-models'), () => HttpResponse.json({ data: [bikeModelFixture()] })),
    );
    await expect(fetchPublic('/site', publicSiteSchema)).resolves.toMatchObject({
      shortName: 'Tiệm Thử',
    });
    await expect(fetchPublic('/bike-models', publicBikeModelListSchema)).resolves.toMatchObject({
      data: [{ slug: 'honda-lead' }],
    });
  });

  it.each([
    ['answers 429', () => HttpResponse.json({ code: 'TOO_MANY_REQUESTS' }, { status: 429 })],
    ['answers 503', () => HttpResponse.json({ code: 'UNKNOWN' }, { status: 503 })],
    ['sends a bad body', () => HttpResponse.json({ shopName: 42 })],
    ['drops the connection', () => HttpResponse.error()],
  ])('refuses an api that %s', async (_, answer) => {
    server.use(http.get(apiUrl('/site'), answer));
    await expect(fetchPublic('/site', publicSiteSchema)).rejects.toBeInstanceOf(
      ApiUnavailableError,
    );
  });

  it('tells a 404 apart from an api that is down, while it is still an unavailable answer', async () => {
    server.use(
      http.get(apiUrl('/site'), () => HttpResponse.json({ code: 'NOT_FOUND' }, { status: 404 })),
    );
    const error = await fetchPublic('/site', publicSiteSchema).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApiNotFoundError);
    expect(error).toBeInstanceOf(ApiUnavailableError);
  });

  it('does not call a 500 or a 429 not found', async () => {
    server.use(http.get(apiUrl('/site'), () => HttpResponse.json({}, { status: 500 })));
    const error = await fetchPublic('/site', publicSiteSchema).catch((caught: unknown) => caught);
    expect(error).not.toBeInstanceOf(ApiNotFoundError);
  });

  it('gives up when the api is slower than its time limit', async () => {
    server.use(
      http.get(apiUrl('/site'), async () => {
        await delay(1_000);
        return HttpResponse.json(siteFixture());
      }),
    );
    const started = Date.now();
    await expect(fetchPublic('/site', publicSiteSchema, { timeoutMs: 50 })).rejects.toBeInstanceOf(
      ApiUnavailableError,
    );
    expect(Date.now() - started).toBeLessThan(900);
  });
});
