import { describe, expect, it } from 'vitest';
import { articleEntryFixture } from '~/testing/msw/public-api';
import { isPageEntry } from './page-entries';

describe('isPageEntry', () => {
  const entry = articleEntryFixture({ kind: 'PAGE', page: 'FAQ', locale: 'vi', slug: '' });

  it('is true for the page in its own language', () => {
    expect(isPageEntry(entry, 'FAQ', 'vi')).toBe(true);
  });

  it('is false for another page, another language, or an article of another kind', () => {
    expect(isPageEntry(entry, 'ABOUT', 'vi')).toBe(false);
    expect(isPageEntry(entry, 'FAQ', 'en')).toBe(false);
    expect(isPageEntry({ ...entry, kind: 'GUIDE' }, 'FAQ', 'vi')).toBe(false);
  });
});
