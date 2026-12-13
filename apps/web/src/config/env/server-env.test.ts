// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { parseServerEnv } from './server-env';

const BASE = { API_URL: 'http://motorent-api:3000', SITE_URL: 'https://motorent.example/x/' };

describe('parseServerEnv', () => {
  it('reads the api url and the site origin', () => {
    expect(parseServerEnv(BASE)).toEqual({
      API_URL: 'http://motorent-api:3000',
      SITE_URL: 'https://motorent.example',
      SITE_INDEXING: false,
      PHOTO_ORIGINS: [],
    });
  });

  it('reads the photo origins as a space-separated list, and refuses a non-url', () => {
    expect(
      parseServerEnv({ ...BASE, PHOTO_ORIGINS: ' https://a.example/x  http://127.0.0.1:9090 ' })
        .PHOTO_ORIGINS,
    ).toEqual(['https://a.example', 'http://127.0.0.1:9090']);
    expect(() => parseServerEnv({ ...BASE, PHOTO_ORIGINS: 'not-a-url' })).toThrow(/PHOTO_ORIGINS/);
  });

  it('refuses a missing or malformed API_URL', () => {
    expect(() => parseServerEnv({ SITE_URL: BASE.SITE_URL })).toThrow(/API_URL/);
    expect(() => parseServerEnv({ ...BASE, API_URL: 'not a url' })).toThrow(/API_URL/);
  });

  it('indexes only when SITE_INDEXING is exactly true', () => {
    expect(parseServerEnv({ ...BASE, SITE_INDEXING: 'true' }).SITE_INDEXING).toBe(true);
    for (const value of ['1', 'yes', 'TRUE', '']) {
      expect(parseServerEnv({ ...BASE, SITE_INDEXING: value }).SITE_INDEXING).toBe(false);
    }
  });
});
