import { describe, expect, it } from 'vitest';
import { lateDial } from './late-dial';
import { PRICE_DAYS_MAX } from './price-days';
import { PRICE_TIERS, priceTier, TIER_SAMPLE_DAYS } from './price-tier';

describe('priceTier', () => {
  it('changes at a week and at a month', () => {
    expect([1, 6, 7, 29, 30, 90].map(priceTier)).toEqual([
      'day',
      'day',
      'week',
      'week',
      'month',
      'month',
    ]);
  });

  it('is all the late dial needs to know of the days', () => {
    const plan = { dayVnd: 150_000, weekVnd: 900_000, monthVnd: 2_500_000, hourVnd: 30_000 };
    for (const offered of [plan, { ...plan, weekVnd: 0 }, { ...plan, monthVnd: 0 }]) {
      for (let days = 1; days <= PRICE_DAYS_MAX; days += 1) {
        expect(lateDial(offered, days), `${days} days`).toEqual(
          lateDial(offered, TIER_SAMPLE_DAYS[priceTier(days)]),
        );
      }
    }
    expect(PRICE_TIERS).toHaveLength(3);
  });
});
