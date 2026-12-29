import { describe, expect, it } from 'vitest';
import { locales } from '~/config/i18n';
import { postmarkDate } from './postmark-date';

const NOON = '2026-12-05T05:00:00.000Z';

describe('postmarkDate', () => {
  it('has the day, the month and the year in the order the language writes them, on two lines', () => {
    for (const locale of ['en', 'fr', 'vi'] as const) {
      expect(postmarkDate(NOON, locale), locale).toEqual(['05 12', '2026']);
    }
    for (const locale of ['ko', 'ja', 'zh'] as const) {
      expect(postmarkDate(NOON, locale), locale).toEqual(['2026', '12 05']);
    }
  });

  it('takes the day in Da Nang', () => {
    expect(postmarkDate('2026-12-31T18:30:00.000Z', 'en')).toEqual(['01 01', '2027']);
  });

  it('never runs past the ring', () => {
    for (const locale of locales) {
      for (const line of postmarkDate(NOON, locale)) expect(line).toMatch(/^[\d ]{4,5}$/);
    }
  });
});
