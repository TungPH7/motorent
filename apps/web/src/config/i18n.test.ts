import { describe, expect, it } from 'vitest';
import { localeOfPathname, localeSettings, locales } from './i18n';

describe('locale settings', () => {
  it('has settings for every language, zh written zh-Hans on the page', () => {
    expect(Object.keys(localeSettings).sort()).toEqual([...locales].sort());
    expect(localeSettings.zh.languageTag).toBe('zh-Hans');
    expect(localeSettings.vi.nativeName).toBe('Tiếng Việt');
  });

  it('writes English dates the day first, as the drawings do, and leaves the page’s tag alone', () => {
    const { languageTag, dateTag } = localeSettings.en;
    expect(languageTag).toBe('en');
    const date = new Intl.DateTimeFormat(dateTag, { dateStyle: 'long', timeZone: 'UTC' });
    expect(date.format(new Date('2026-12-28'))).toBe('28 December 2026');
  });

  it('writes the dates of every other language by its own tag', () => {
    for (const locale of locales.filter((one) => one !== 'en')) {
      expect(localeSettings[locale].dateTag, locale).toBe(localeSettings[locale].languageTag);
    }
  });

  it("reads a path's language, English for anything else", () => {
    expect(localeOfPathname('/ko/xe')).toBe('ko');
    expect(localeOfPathname('/de/x')).toBe('en');
    expect(localeOfPathname('/')).toBe('en');
  });
});
