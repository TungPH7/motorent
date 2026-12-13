import { describe, expect, it } from 'vitest';
import { localeOfPathname, localeSettings, locales } from './i18n';

describe('locale settings', () => {
  it('has settings for every language, zh written zh-Hans on the page', () => {
    expect(Object.keys(localeSettings).sort()).toEqual([...locales].sort());
    expect(localeSettings.zh.languageTag).toBe('zh-Hans');
    expect(localeSettings.vi.nativeName).toBe('Tiếng Việt');
  });

  it("reads a path's language, English for anything else", () => {
    expect(localeOfPathname('/ko/xe')).toBe('ko');
    expect(localeOfPathname('/de/x')).toBe('en');
    expect(localeOfPathname('/')).toBe('en');
  });
});
