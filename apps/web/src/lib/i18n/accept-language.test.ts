import { describe, expect, it } from 'vitest';
import { localeFromAcceptLanguage } from './accept-language';

describe('localeFromAcceptLanguage', () => {
  it('is English without a header or a match', () => {
    expect(localeFromAcceptLanguage(null)).toBe('en');
    expect(localeFromAcceptLanguage('')).toBe('en');
    expect(localeFromAcceptLanguage('de-DE,de;q=0.9')).toBe('en');
  });

  it('takes the first part of a regional tag', () => {
    expect(localeFromAcceptLanguage('zh-CN')).toBe('zh');
    expect(localeFromAcceptLanguage('fr-CA,fr;q=0.8')).toBe('fr');
  });

  it('prefers the higher quality, and the earlier of two equal ones', () => {
    expect(localeFromAcceptLanguage('ko;q=0.5, ja;q=0.9')).toBe('ja');
    expect(localeFromAcceptLanguage('vi, ko')).toBe('vi');
  });

  it('skips a language refused with q=0 and falls through to the next one', () => {
    expect(localeFromAcceptLanguage('ja;q=0, de, ko;q=0.1')).toBe('ko');
  });
});
