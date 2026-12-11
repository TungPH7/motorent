import { describe, expect, it } from 'vitest';
import { safeNextPath } from './safe-next-path';

describe('safeNextPath', () => {
  it('keeps a path on this site, with its query', () => {
    expect(safeNextPath('/users?tab=1')).toBe('/users?tab=1');
  });

  it('falls back to / for anything that could leave the site', () => {
    for (const next of [null, '', 'users', 'https://evil.example', '//evil.example', '/\\evil']) {
      expect(safeNextPath(next)).toBe('/');
    }
  });
});
