import { describe, expect, it } from 'vitest';
import { availabilityView } from './availability';

/** A Friday in Da Nang (10:00, 11 December 2026). */
const FRIDAY = '2026-12-11T03:00:00.000Z';
const plain = (text: string | undefined) => text?.replace(/[\u00a0\u202f]/g, ' ');

describe('availabilityView', () => {
  it("says today's bikes are available", () => {
    expect(availabilityView({ status: 'AVAILABLE_TODAY', availableFrom: null }, 'en')).toEqual({
      tone: 'available',
      key: 'availableToday',
      values: {},
    });
  });

  it("says when a rented model is back, as a day and date in the shop's time zone", () => {
    const back = { status: 'BACK_ON', availableFrom: FRIDAY } as const;
    expect(availabilityView(back, 'en')).toMatchObject({ tone: 'busy', key: 'backOn' });
    expect(plain(availabilityView(back, 'en').values.date)).toBe('Friday, December 11');
    expect(plain(availabilityView(back, 'vi').values.date)).toBe('Thứ Sáu, 11 tháng 12');
    expect(plain(availabilityView(back, 'ja').values.date)).toBe('12月11日金曜日');
  });

  it('says a model is in maintenance', () => {
    expect(availabilityView({ status: 'MAINTENANCE', availableFrom: null }, 'en')).toEqual({
      tone: 'maintenance',
      key: 'maintenance',
      values: {},
    });
  });
});
