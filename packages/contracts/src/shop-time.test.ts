import { describe, expect, it } from 'vitest';
import { bucketOf, periodBuckets, periodRange, shopDateOf, shopDayStart } from './shop-time.js';

describe('shop time', () => {
  it('starts a shop day at 17:00 UTC the day before', () => {
    expect(shopDayStart('2026-12-13').toISOString()).toBe('2026-12-12T17:00:00.000Z');
  });

  it('reads the shop date of an instant', () => {
    expect(shopDateOf(new Date('2026-12-12T16:59:59.999Z'))).toBe('2026-12-12');
    expect(shopDateOf(new Date('2026-12-12T17:00:00.000Z'))).toBe('2026-12-13');
  });

  it('buckets by day, month and year in shop time', () => {
    const at = new Date('2026-12-31T17:30:00Z');
    expect(bucketOf('DAY', at)).toBe('2027-01-01');
    expect(bucketOf('MONTH', at)).toBe('2027-01');
    expect(bucketOf('YEAR', at)).toBe('2027');
  });

  it('lists the buckets and range of a period', () => {
    const february = periodBuckets('DAY', '2026-02');
    expect(february).toHaveLength(28);
    expect(february[0]).toBe('2026-02-01');
    expect(periodBuckets('MONTH', '2026')).toEqual([
      '2026-01',
      '2026-02',
      '2026-03',
      '2026-04',
      '2026-05',
      '2026-06',
      '2026-07',
      '2026-08',
      '2026-09',
      '2026-10',
      '2026-11',
      '2026-12',
    ]);
    expect(periodRange('DAY', '2026-12')).toEqual({ from: '2026-12-01', to: '2027-01-01' });
    expect(periodRange('MONTH', '2026')).toEqual({ from: '2026-01-01', to: '2027-01-01' });
  });
});
