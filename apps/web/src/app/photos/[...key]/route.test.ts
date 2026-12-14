// @vitest-environment node
import { HttpResponse, http } from 'msw';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { server } from '~/testing/msw/server';

const BASE = 'https://photos.test/public';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

async function get(key: string[], base: string | null = BASE) {
  vi.resetModules();
  vi.stubEnv('S3_PUBLIC_BASE_URL', base ?? '');
  const { GET } = await import('./route');
  return GET(new Request(`http://site.test/photos/${key.join('/')}`), {
    params: Promise.resolve({ key }),
  });
}

describe('GET /photos/<key>', () => {
  it('streams the photo with a year-long immutable cache', async () => {
    server.use(
      http.get(`${BASE}/bike-models/m1/p1.jpg`, () =>
        HttpResponse.arrayBuffer(new Uint8Array([0xff, 0xd8, 0xff]).buffer, {
          headers: { 'content-type': 'image/jpeg' },
        }),
      ),
    );
    const response = await get(['bike-models', 'm1', 'p1.jpg']);
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('image/jpeg');
    expect(response.headers.get('cache-control')).toBe('public, max-age=31536000, immutable');
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(
      new Uint8Array([0xff, 0xd8, 0xff]),
    );
  });

  it('answers 404 for a key outside the public prefixes, without asking S3', async () => {
    const asked = vi.fn();
    server.use(http.get(`${BASE}/*`, () => (asked(), HttpResponse.text('x'))));
    for (const key of [
      ['contracts', 'c1', 'p.jpg'],
      ['bike-models', '..', 'x.jpg'],
    ]) {
      expect((await get(key)).status).toBe(404);
    }
    expect(asked).not.toHaveBeenCalled();
  });

  it('answers 404 when S3 has no such photo', async () => {
    server.use(
      http.get(`${BASE}/bike-models/m1/gone.jpg`, () => new HttpResponse(null, { status: 404 })),
    );
    expect((await get(['bike-models', 'm1', 'gone.jpg'])).status).toBe(404);
  });

  it('answers 404 when the site has no S3_PUBLIC_BASE_URL', async () => {
    expect((await get(['bike-models', 'm1', 'p1.jpg'], null)).status).toBe(404);
  });
});
