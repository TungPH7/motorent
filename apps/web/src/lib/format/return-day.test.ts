import type { ModelAvailability } from '@motorent/contracts/availability';
import { describe, expect, it } from 'vitest';
import { returnDay } from './return-day';

const RENTED: ModelAvailability = { status: 'BACK_ON', availableFrom: '2027-01-03' };

const NOW = new Date('2026-12-31T05:00:00.000Z');

describe('returnDay', () => {
  it.each([
    ['en', '3', 'January', 'Jan'],
    ['fr', '3', 'janvier', 'janv.'],
    ['vi', '3', 'Tháng 1', 'Tháng 1'],
    ['ja', '3', '1月', '1月'],
    ['ko', '3', '1월', '1월'],
  ] as const)('writes the leaf of the calendar in %s', (locale, day, month, shortMonth) => {
    expect(returnDay(RENTED, locale, NOW)).toMatchObject({ day, month, shortMonth });
  });

  it('writes the day and the short month as the language does', () => {
    const shortDate = (locale: 'en' | 'fr' | 'ja') => returnDay(RENTED, locale, NOW)?.shortDate;
    expect(shortDate('en')).toBe('3 Jan');
    expect(shortDate('fr')).toBe('3 janv.');
    expect(shortDate('ja')).toBe('1月3日');
  });

  it("is today's leaf, by the shop's date, for an answer cached before midnight", () => {
    // Midnight of 4 January in Da Nang, still the 3rd in UTC.
    const midnight = new Date('2027-01-03T17:00:00.000Z');
    expect(returnDay(RENTED, 'en', midnight)).toMatchObject({ day: '4', date: '4 January' });
    const before = new Date(midnight.getTime() - 1);
    expect(returnDay(RENTED, 'en', before)).toMatchObject({ day: '3', date: '3 January' });
  });

  it('is null for an overdue bike: nobody knows the day', () => {
    expect(returnDay({ status: 'BACK_ON', availableFrom: null }, 'en', NOW)).toBeNull();
  });

  it('is null for a bike that is not rented out', () => {
    expect(returnDay({ status: 'AVAILABLE_TODAY', availableFrom: null }, 'en', NOW)).toBeNull();
    expect(returnDay({ status: 'MAINTENANCE', availableFrom: null }, 'en', NOW)).toBeNull();
  });
});
