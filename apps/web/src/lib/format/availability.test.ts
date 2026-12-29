import type { ModelAvailability } from '@motorent/contracts/availability';
import { describe, expect, it } from 'vitest';
import { availabilityView } from './availability';

/** 23:30 on Thursday 10 December 2026 in Da Nang. */
const NOW = new Date('2026-12-10T16:30:00.000Z');
const backOn = (availableFrom: string | null): ModelAvailability => ({
  status: 'BACK_ON',
  availableFrom,
});
const plain = (text: string | undefined) => text?.replace(/[\u00a0\u202f]/g, ' ');

describe('availabilityView', () => {
  it("says today's bikes are available", () => {
    expect(availabilityView({ status: 'AVAILABLE_TODAY', availableFrom: null }, 'en', NOW)).toEqual(
      { tone: 'available', key: 'availableToday', values: {} },
    );
  });

  it("says when a rented model is back, as a day and date in the shop's time zone", () => {
    const friday = backOn('2026-12-11');
    expect(availabilityView(friday, 'en', NOW)).toMatchObject({ tone: 'busy', key: 'backOn' });
    expect(plain(availabilityView(friday, 'en', NOW).values.date)).toBe('Friday, December 11');
    expect(plain(availabilityView(friday, 'vi', NOW).values.date)).toBe('Thứ Sáu, 11 tháng 12');
    expect(plain(availabilityView(friday, 'ja', NOW).values.date)).toBe('12月11日金曜日');
  });

  it("says a rented model is back today, by the shop's date", () => {
    const today = { tone: 'busy', key: 'backToday', values: {} };
    expect(availabilityView(backOn('2026-12-10'), 'en', NOW)).toEqual(today);
    // Half an hour later it is Friday in Da Nang, still Thursday in UTC.
    const afterMidnight = new Date('2026-12-10T17:00:00.000Z');
    expect(availabilityView(backOn('2026-12-11'), 'en', afterMidnight)).toEqual(today);
    // An answer cached just before midnight never names a day that is over.
    expect(availabilityView(backOn('2026-12-10'), 'en', afterMidnight)).toEqual(today);
  });

  it('says an overdue model is rented out, with no date', () => {
    expect(availabilityView(backOn(null), 'en', NOW)).toEqual({
      tone: 'busy',
      key: 'rentedOut',
      values: {},
    });
  });

  it('says a model is in maintenance', () => {
    expect(availabilityView({ status: 'MAINTENANCE', availableFrom: null }, 'en', NOW)).toEqual({
      tone: 'maintenance',
      key: 'maintenance',
      values: {},
    });
  });
});
