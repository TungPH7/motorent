// @vitest-environment node
import { describe, expect, it } from 'vitest';
import nextConfig from '../../next.config';

describe('next.config', () => {
  // Streamed metadata lands in the body when it is ready after the shell. Search engines and link
  // previews read a canonical or hreflang link in the head only.
  it.each([
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15',
    'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
    'KAKAOTALK 11.0.0',
  ])('writes the metadata in the head for "%s"', (userAgent) => {
    expect(nextConfig.htmlLimitedBots).toBeInstanceOf(RegExp);
    expect(nextConfig.htmlLimitedBots?.test(userAgent)).toBe(true);
  });
});
