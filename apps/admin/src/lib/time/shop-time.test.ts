import { describe, expect, it } from 'vitest';
import {
  addShopDays,
  fromShopInput,
  shopDate,
  shopDayStart,
  shopWeekday,
  toShopInput,
} from './shop-time';

describe('shop time', () => {
  it('runs on a device set to New York, not to Da Nang', () => {
    expect(new Date('2026-12-20T12:00:00Z').getTimezoneOffset()).toBe(300);
  });

  it('shows a moment as the wall clock of the shop', () => {
    expect(toShopInput('2026-12-20T02:00:00.000Z')).toBe('2026-12-20T09:00');
    expect(toShopInput('2026-12-20T17:30:00.000Z')).toBe('2026-12-21T00:30');
  });

  it('reads a wall-clock time typed in the shop as the moment it names', () => {
    expect(fromShopInput('2026-12-20T09:00')).toBe('2026-12-20T02:00:00.000Z');
    expect(fromShopInput('2026-12-21T00:30')).toBe('2026-12-20T17:30:00.000Z');
  });

  it('reads nothing from an empty or broken value', () => {
    expect(fromShopInput('')).toBeNull();
    expect(fromShopInput('2026-12-20')).toBeNull();
    expect(fromShopInput('2026-13-40T25:00')).toBeNull();
  });

  it('finds the shop day of a moment, its start, and the days after it', () => {
    const lateEvening = new Date('2026-12-20T16:30:00.000Z'); // 23:30 in Da Nang
    expect(shopDate(lateEvening)).toBe('2026-12-20');
    expect(shopDayStart(lateEvening).toISOString()).toBe('2026-12-19T17:00:00.000Z');
    expect(addShopDays(shopDayStart(lateEvening), 7).toISOString()).toBe(
      '2026-12-26T17:00:00.000Z',
    );
    expect(shopDate(new Date('2026-12-20T17:00:00.000Z'))).toBe('2026-12-21');
  });

  it('names the weekday of a shop date', () => {
    expect(shopWeekday('2026-12-20')).toBe('SUN');
    expect(shopWeekday('2026-12-21')).toBe('MON');
  });
});
