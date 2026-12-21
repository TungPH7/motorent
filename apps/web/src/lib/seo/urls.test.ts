import { describe, expect, it } from 'vitest';
import { languageAlternates } from './urls';

const SITE = 'https://site.test';

describe('languageAlternates', () => {
  it('lists every language for one path, x-default on English', () => {
    expect(languageAlternates(SITE, '/bikes')).toEqual({
      en: 'https://site.test/en/bikes',
      ko: 'https://site.test/ko/bikes',
      fr: 'https://site.test/fr/bikes',
      'zh-Hans': 'https://site.test/zh/bikes',
      ja: 'https://site.test/ja/bikes',
      vi: 'https://site.test/vi/bikes',
      'x-default': 'https://site.test/en/bikes',
    });
  });

  it('lists only the languages it has a path for, each with its own path', () => {
    expect(languageAlternates(SITE, { en: '/guides/a', zh: '/guides/b' })).toEqual({
      en: 'https://site.test/en/guides/a',
      'zh-Hans': 'https://site.test/zh/guides/b',
      'x-default': 'https://site.test/en/guides/a',
    });
  });

  it('puts x-default on the first language of the list when English is missing', () => {
    expect(languageAlternates(SITE, { vi: '/guides/v', ko: '/guides/k' })).toEqual({
      ko: 'https://site.test/ko/guides/k',
      vi: 'https://site.test/vi/guides/v',
      'x-default': 'https://site.test/ko/guides/k',
    });
  });
});
