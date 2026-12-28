import { WEEKDAYS } from '@motorent/contracts/settings';
import { describe, expect, it } from 'vitest';
import { NO_VALUE, shopValueText, type ShopValueLabels } from './shop-value';

const plain = (text: string) => text.replace(/[\u00a0\u202f\u2009]/g, ' ');

const LABELS: ShopValueLabels = {
  closed: 'Closed',
  distance: (km) => `${km} km`,
  dayRange: (from, to) => `${from}–${to}`,
  hoursGroup: (days, hours) => `${days} ${hours}`,
};

const week = (closedDays: string[], opens = '07:30') =>
  WEEKDAYS.map((day) => ({
    day,
    closed: closedDays.includes(day),
    opensAt: opens,
    closesAt: '21:00',
  }));

describe('shopValueText', () => {
  it('writes dong the Vietnamese way in every language', () => {
    expect(shopValueText({ type: 'VND', amount: 150_000 }, 'en', LABELS)).toBe('150.000\u00a0₫');
    expect(plain(shopValueText({ type: 'VND', amount: 150_000 }, 'vi', LABELS))).toBe('150.000 ₫');
  });

  it('gives the distance in kilometres to the message that writes it', () => {
    expect(shopValueText({ type: 'DISTANCE', meters: 2_500 }, 'en', LABELS)).toBe('2.5 km');
  });

  it('groups days in a row with the same hours into one line for a sentence', () => {
    const text = plain(
      shopValueText({ type: 'OPENING_HOURS', hours: week(['SUN']) }, 'en', LABELS),
    );
    expect(text).toBe('Monday–Saturday 7:30 AM – 9:00 PM and Sunday Closed');
  });

  it('keeps a day with other hours apart, and names a single day without a range', () => {
    const hours = week([]).map((entry) =>
      entry.day === 'WED' ? { ...entry, opensAt: '09:00' } : entry,
    );
    const text = plain(shopValueText({ type: 'OPENING_HOURS', hours }, 'en', LABELS));
    expect(text).toBe(
      'Monday–Tuesday 7:30 AM – 9:00 PM, Wednesday 9:00 AM – 9:00 PM, and Thursday–Sunday 7:30 AM – 9:00 PM',
    );
  });

  it('gives a dash for a number that is gone', () => {
    expect(shopValueText(null, 'en', LABELS)).toBe(NO_VALUE);
    expect(shopValueText(undefined, 'en', LABELS)).toBe(NO_VALUE);
    expect(NO_VALUE).toBe('—');
  });
});
