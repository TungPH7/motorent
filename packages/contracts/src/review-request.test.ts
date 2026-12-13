import { describe, expect, it } from 'vitest';
import { SITE_LOCALES } from './locales.js';
import { guestLocale, reviewRequestText } from './review-request.js';

describe('review request', () => {
  it('picks the guest language from the nationality, English otherwise', () => {
    expect(guestLocale('KR')).toBe('ko');
    expect(guestLocale('JP')).toBe('ja');
    expect(guestLocale('TW')).toBe('zh');
    expect(guestLocale('FR')).toBe('fr');
    expect(guestLocale('VN')).toBe('vi');
    expect(guestLocale('DE')).toBe('en');
    expect(guestLocale(null)).toBe('en');
  });

  it('writes the message in every language with the name, shop and link', () => {
    const link = 'https://g.page/r/abc/review';
    for (const locale of SITE_LOCALES) {
      const text = reviewRequestText(locale, { name: 'Kim {link}', shop: 'Red Ride', link });
      expect(text).toContain('Kim {link}');
      expect(text).toContain('Red Ride');
      expect(text).toContain(link);
      expect(text.replace('Kim {link}', '')).not.toMatch(/[{}]/);
    }
  });
});
