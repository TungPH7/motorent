import { WEEKDAYS } from '@motorent/contracts/settings';
import { describe, expect, it } from 'vitest';
import { NO_VALUE, shopValueLines } from './shop-value';

const plain = (lines: string[]) => lines.map((line) => line.replace(/[\u00a0\u202f]/g, ' '));

describe('shopValueLines', () => {
  it('writes dong the way the language writes money', () => {
    expect(shopValueLines({ type: 'VND', amount: 150_000 }, 'en', 'Closed')).toEqual(['₫150,000']);
    expect(plain(shopValueLines({ type: 'VND', amount: 150_000 }, 'vi', 'Đóng cửa'))).toEqual([
      '150.000 ₫',
    ]);
  });

  it('writes a distance in kilometres', () => {
    expect(shopValueLines({ type: 'DISTANCE', meters: 3_000 }, 'en', 'Closed')).toEqual(['3 km']);
  });

  it('gives one line for each day of the opening hours, with the closed word', () => {
    const hours = WEEKDAYS.map((day) => ({
      day,
      closed: day === 'SUN',
      opensAt: '07:30',
      closesAt: '21:00',
    }));
    const lines = shopValueLines({ type: 'OPENING_HOURS', hours }, 'en', 'Closed');
    expect(lines).toHaveLength(7);
    expect(lines[0]).toMatch(/^Monday\b.*7:30/);
    expect(lines[6]).toBe('Sunday Closed');
  });

  it('gives a dash for a number that is gone', () => {
    expect(shopValueLines(null, 'en', 'Closed')).toEqual([NO_VALUE]);
    expect(shopValueLines(undefined, 'en', 'Closed')).toEqual([NO_VALUE]);
    expect(NO_VALUE).toBe('—');
  });
});
