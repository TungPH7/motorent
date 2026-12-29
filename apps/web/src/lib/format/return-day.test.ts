import type { ModelAvailability } from '@motorent/contracts/availability';
import { describe, expect, it } from 'vitest';
import { returnDay } from './return-day';

const RENTED: ModelAvailability = { status: 'BACK_ON', availableFrom: '2027-01-03' };

describe('returnDay', () => {
  it.each([
    ['en', '3', 'January'],
    ['fr', '3', 'janvier'],
    ['vi', '3', 'Tháng 1'],
    ['ja', '3', '1月'],
    ['ko', '3', '1월'],
  ] as const)('writes the leaf of the calendar in %s', (locale, day, month) => {
    expect(returnDay(RENTED, locale)).toMatchObject({ day, month });
  });

  it('is null for an overdue bike: nobody knows the day', () => {
    expect(returnDay({ status: 'BACK_ON', availableFrom: null }, 'en')).toBeNull();
  });

  it('is null for a bike that is not rented out', () => {
    expect(returnDay({ status: 'AVAILABLE_TODAY', availableFrom: null }, 'en')).toBeNull();
    expect(returnDay({ status: 'MAINTENANCE', availableFrom: null }, 'en')).toBeNull();
  });
});
