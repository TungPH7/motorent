import { describe, expect, it } from 'vitest';
import {
  revenueQuerySchema,
  revenueRangeQuerySchema,
  summarizeRevenue,
  vehicleAt,
  type RevenuePayment,
} from './revenue.js';
import { periodBuckets } from './shop-time.js';

const payment = (
  amountVnd: number,
  at: string,
  extra: Partial<RevenuePayment> = {},
): RevenuePayment => ({
  amountVnd,
  category: 'RENT',
  method: 'CASH',
  receivedAt: new Date(at),
  receivedById: 'staff-a',
  vehicleId: 'bike-1',
  ...extra,
});

describe('revenue', () => {
  it("sums each day's takings, deposit deductions and give-backs included", () => {
    const totals = summarizeRevenue(
      [
        payment(450_000, '2026-12-01T03:00:00Z'),
        payment(100_000, '2026-12-01T16:59:00Z', { category: 'DAMAGE', method: 'DEPOSIT' }),
        payment(-100_000, '2026-12-01T17:00:00Z', {
          receivedById: 'staff-b',
          vehicleId: 'bike-2',
        }),
      ],
      'DAY',
      periodBuckets('DAY', '2026-12'),
    );
    expect(totals.buckets).toHaveLength(31);
    const [first, second, third] = totals.buckets;
    expect(first).toMatchObject({
      period: '2026-12-01',
      totalVnd: 550_000,
      byMethod: { CASH: 450_000, TRANSFER: 0, DEPOSIT: 100_000 },
    });
    expect(first?.byCategory.DAMAGE).toBe(100_000);
    expect(second).toMatchObject({ period: '2026-12-02', totalVnd: -100_000 });
    expect(third).toMatchObject({ period: '2026-12-03', totalVnd: 0 });
    expect(totals.totalVnd).toBe(450_000);
    expect(totals.byVehicle).toEqual([
      { vehicleId: 'bike-1', totalVnd: 550_000 },
      { vehicleId: 'bike-2', totalVnd: -100_000 },
    ]);
    expect(totals.byStaff).toEqual([
      { userId: 'staff-a', totalVnd: 550_000 },
      { userId: 'staff-b', totalVnd: -100_000 },
    ]);
  });

  it('gives a payment to the bike the guest had then', () => {
    const segments = [
      { vehicleId: 'bike-1', from: '2026-12-01T00:00:00.000Z', until: '2026-12-03T00:00:00.000Z' },
      { vehicleId: 'bike-2', from: '2026-12-03T00:00:00.000Z', until: '2026-12-05T00:00:00.000Z' },
    ];
    expect(vehicleAt(segments, new Date('2026-12-02T00:00:00Z'))).toBe('bike-1');
    expect(vehicleAt(segments, new Date('2026-12-03T00:00:00Z'))).toBe('bike-2');
    expect(vehicleAt(segments, new Date('2026-11-30T00:00:00Z'))).toBe('bike-1');
    expect(vehicleAt(segments, new Date('2026-12-06T00:00:00Z'))).toBe('bike-2');
  });

  it('accepts a period only in the shape of its granularity', () => {
    const ok = (value: object) => revenueQuerySchema.safeParse(value).success;
    expect(ok({ granularity: 'DAY', period: '2026-12' })).toBe(true);
    expect(ok({ granularity: 'DAY', period: '2026' })).toBe(false);
    expect(ok({ granularity: 'MONTH', period: '2026' })).toBe(true);
    expect(ok({ granularity: 'YEAR' })).toBe(true);

    const range = (from: string, to: string) =>
      revenueRangeQuerySchema.safeParse({ from, to }).success;
    expect(range('2026-12-02', '2026-12-01')).toBe(false);
    expect(range('2026-01-01', '2027-01-02')).toBe(false);
    expect(range('2026-01-01', '2027-01-01')).toBe(true);
  });
});
