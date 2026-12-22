import { describe, expect, it } from 'vitest';
import { safeSitePath } from './safe-site-path';

describe('safeSitePath', () => {
  it('keeps a path of the site, with its query', () => {
    expect(safeSitePath('/fr/guides/x?a=1', '/en')).toBe('/fr/guides/x?a=1');
  });
  it.each([
    null,
    '',
    'x',
    '//evil.example',
    '/\\evil.example',
    'https://evil.example',
    '/\t/evil.example',
    '/\n/evil.example',
    '/\r/evil.example',
    '/%09/evil.example'.replace('%09', '\t'),
  ])('falls back for %s', (path) => {
    expect(safeSitePath(path, '/en')).toBe('/en');
  });
});
