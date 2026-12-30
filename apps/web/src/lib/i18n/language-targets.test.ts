import { describe, expect, it } from 'vitest';
import { articleEntryFixture } from '~/testing/msw/public-api';
import { languageTargets } from './language-targets';
import { pathInLanguage } from './path-in-language';

const page = (pageName: 'ABOUT' | 'FAQ', locale: 'en' | 'vi') =>
  articleEntryFixture({ kind: 'PAGE', page: pageName, locale, slug: '', alternates: {} });

describe('languageTargets', () => {
  it('lists, for each site page, the languages it is published in; pages are not guides', () => {
    const targets = languageTargets(
      [page('ABOUT', 'vi'), page('FAQ', 'en'), page('FAQ', 'vi')],
      'en',
    );
    expect(targets.pageLocales).toEqual({
      ABOUT: ['vi'],
      CONTACT: [],
      FAQ: ['en', 'vi'],
      TERMS: [],
      PRIVACY: [],
    });
    expect(targets.guideLocales).toEqual([]);
    expect(targets.guides).toEqual({});
  });
});

describe('pathInLanguage for the site pages', () => {
  const targets = languageTargets([page('ABOUT', 'vi')], 'vi');

  it('keeps the path in a language that has the page', () => {
    expect(pathInLanguage('/about', 'vi', targets)).toBe('/about');
  });

  it('goes to the home page in a language that does not have the page', () => {
    expect(pathInLanguage('/about', 'en', targets)).toBe('/');
    expect(pathInLanguage('/faq', 'vi', targets)).toBe('/');
  });

  it('keeps /privacy in every language, since the built-in page is always there', () => {
    expect(pathInLanguage('/privacy', 'en', targets)).toBe('/privacy');
  });

  it('leaves the other pages at the same path', () => {
    expect(pathInLanguage('/prices', 'en', targets)).toBe('/prices');
  });
});
