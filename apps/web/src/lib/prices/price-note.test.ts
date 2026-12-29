import type { RatePlan } from '@motorent/contracts/pricing';
import { describe, expect, it } from 'vitest';
import { priceNote } from './price-note';

const evo: RatePlan = { dayVnd: 150_000, weekVnd: 900_000, monthVnd: 2_500_000, hourVnd: 30_000 };
const sirius: RatePlan = {
  dayVnd: 120_000,
  weekVnd: 720_000,
  monthVnd: 2_000_000,
  hourVnd: 25_000,
};
const shop = [evo, sirius];

describe('priceNote', () => {
  it('has one note for each range of days', () => {
    expect([1, 6, 7, 29, 30, 89, 90].map((days) => priceNote(shop, days))).toEqual([
      { key: 'weekCap', days: 6 },
      { key: 'weekCap', days: 6 },
      { key: 'monthCap', days: 20 },
      { key: 'monthCap', days: 20 },
      { key: 'monthRate' },
      { key: 'monthRate' },
      { key: 'ask' },
    ]);
  });

  it('says nothing about 6 and 7 days when one model charges them differently', () => {
    expect(priceNote([evo, { ...sirius, weekVnd: 800_000 }], 4)).toBeNull();
  });

  it('says nothing about 20 and 30 days when one model charges them differently', () => {
    expect(priceNote([evo, { ...sirius, monthVnd: 3_000_000 }], 10)).toBeNull();
  });

  it('says nothing that a model without the plan would make false', () => {
    const noLongPlans = { ...sirius, weekVnd: 0, monthVnd: 0 };
    expect([4, 10, 45].map((days) => priceNote([evo, noLongPlans], days))).toEqual([
      null,
      null,
      null,
    ]);
  });

  it('says nothing without a model', () => {
    expect([4, 10, 45, 90].map((days) => priceNote([], days))).toEqual([null, null, null, null]);
  });
});
