// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

async function robotsWith(indexing: string) {
  vi.resetModules();
  vi.stubEnv('SITE_INDEXING', indexing);
  const { default: robots } = await import('./robots');
  return robots();
}

describe('robots.txt', () => {
  it('keeps every crawler out until SITE_INDEXING is true', async () => {
    expect((await robotsWith('false')).rules).toEqual({ userAgent: '*', disallow: '/' });
    expect((await robotsWith('true')).rules).toEqual({ userAgent: '*', allow: '/' });
  });

  it('points crawlers at the sitemap once indexing is on', async () => {
    expect((await robotsWith('true')).sitemap).toBe('https://site.test/sitemap.xml');
    expect((await robotsWith('false')).sitemap).toBeUndefined();
  });
});
