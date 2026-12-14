// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';

const KEY = 'a1b2c3d4e5f6a7b8c9d0';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

/** Asks for /<asked>.txt, which next.config rewrites here, with INDEXNOW_KEY set to `key`. */
async function keyFile(asked: string, key: string) {
  vi.resetModules();
  vi.stubEnv('INDEXNOW_KEY', key);
  const { GET } = await import('./route');
  return GET(new Request(`https://site.test/${asked}.txt`), {
    params: Promise.resolve({ key: asked }),
  });
}

describe('the IndexNow key file', () => {
  it('serves the key only when one is set', async () => {
    const served = await keyFile(KEY, KEY);
    expect(served.status).toBe(200);
    expect(served.headers.get('content-type')).toMatch(/^text\/plain/);
    expect(await served.text()).toBe(KEY);
    expect((await keyFile(KEY, '')).status).toBe(404);
    expect((await keyFile('ffffffffffffffffffff', KEY)).status).toBe(404);
  });
});
