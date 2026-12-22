import { describe, expect, it } from 'vitest';
import { articleEntryFixture } from '~/testing/msw/public-api';
import { pageLanguagePaths } from './page-paths';

describe('pageLanguagePaths', () => {
  it('gives the page path in each language the page is published in', () => {
    const entries = [
      articleEntryFixture({ kind: 'PAGE', page: 'FAQ', locale: 'en', slug: '' }),
      articleEntryFixture({ kind: 'PAGE', page: 'FAQ', locale: 'vi', slug: '' }),
      articleEntryFixture({ kind: 'PAGE', page: 'ABOUT', locale: 'ko', slug: '' }),
      articleEntryFixture({ locale: 'fr' }),
    ];
    expect(pageLanguagePaths(entries, 'FAQ')).toEqual({ en: '/faq', vi: '/faq' });
    expect(pageLanguagePaths(entries, 'TERMS')).toEqual({});
  });
});
