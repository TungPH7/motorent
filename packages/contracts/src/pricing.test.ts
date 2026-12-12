import { describe, expect, it } from 'vitest';
import { lateFee, rentalPrice, type RatePlan } from './pricing.js';

const lead: RatePlan = {
  dayVnd: 150_000,
  weekVnd: 900_000,
  monthVnd: 2_500_000,
  hourVnd: 30_000,
};
const day = 24 * 60;

describe('rentalPrice', () => {
  it('uses the day price for 1–6 days', () => {
    expect(rentalPrice(lead, 1 * day).totalVnd).toBe(150_000);
    expect(rentalPrice(lead, 6 * day)).toMatchObject({ tier: 'DAY', totalVnd: 900_000 });
  });

  it('uses week ÷ 7 from 7 days and rounds to 1,000 (spec: 10 days = 1,286,000)', () => {
    expect(rentalPrice(lead, 7 * day)).toMatchObject({ tier: 'WEEK', totalVnd: 900_000 });
    expect(rentalPrice(lead, 10 * day).totalVnd).toBe(1_286_000);
  });

  it('caps 20–29 days at the month price', () => {
    expect(rentalPrice(lead, 20 * day)).toMatchObject({ totalVnd: 2_500_000, capped: true });
    expect(rentalPrice(lead, 29 * day).totalVnd).toBe(2_500_000);
    expect(rentalPrice(lead, 10 * day).capped).toBe(false);
  });

  it('uses month ÷ 30 from 30 days', () => {
    expect(rentalPrice(lead, 30 * day)).toMatchObject({ tier: 'MONTH', totalVnd: 2_500_000 });
    expect(rentalPrice(lead, 31 * day).totalVnd).toBe(2_583_000);
  });

  it('charges extra hours at the hour price, at most one tier day (30 h = 1 day + 6 h)', () => {
    expect(rentalPrice(lead, 30 * 60)).toMatchObject({
      days: 1,
      extraHours: 6,
      totalVnd: 150_000 + 150_000,
    });
    expect(rentalPrice({ ...lead, hourVnd: 20_000 }, 30 * 60).totalVnd).toBe(270_000);
  });

  it('rounds started hours up: 24 h 30 min is 1 day + 1 hour', () => {
    expect(rentalPrice(lead, day + 30)).toMatchObject({ days: 1, extraHours: 1 });
  });

  it('turns 23 h 59 min after whole days into one more day', () => {
    expect(rentalPrice(lead, 2 * day - 1)).toMatchObject({ days: 2, extraHours: 0 });
  });

  it('prices less than a day by the hour, at most one day', () => {
    expect(rentalPrice(lead, 3 * 60)).toMatchObject({ days: 0, tier: 'DAY', totalVnd: 90_000 });
    expect(rentalPrice(lead, 10 * 60).totalVnd).toBe(150_000);
  });

  it('never charges less for a longer rental', () => {
    // every hour from 1 h to 90 days, for the spec prices and for odd ones (week > 7 × day)
    for (const plan of [
      lead,
      { dayVnd: 100_000, weekVnd: 800_000, monthVnd: 2_000_000, hourVnd: 50_000 },
    ]) {
      let previous = 0;
      for (let minutes = 60; minutes <= 90 * day; minutes += 60) {
        const { totalVnd } = rentalPrice(plan, minutes);
        expect(totalVnd).toBeGreaterThanOrEqual(previous);
        previous = totalVnd;
      }
    }
  });

  it('never charges less for a longer rental, whatever four prices it is given', () => {
    // Reviewer's case: a month price under the week price made 7 days cheaper than 6 days 23 hours.
    const monthBelowWeek = {
      dayVnd: 150_000,
      weekVnd: 900_000,
      monthVnd: 800_000,
      hourVnd: 30_000,
    };
    expect(rentalPrice(monthBelowWeek, 7 * day).totalVnd).toBeGreaterThanOrEqual(
      rentalPrice(monthBelowWeek, 6 * day + 23 * 60).totalVnd,
    );
    // Random price sets from a fixed seed, every hour over 40 days.
    let seed = 20_261_212;
    const nextPrice = () => {
      seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648;
      return 1_000 * (1 + (seed % 3_000));
    };
    for (let set = 0; set < 300; set += 1) {
      const plan = {
        dayVnd: nextPrice(),
        weekVnd: nextPrice(),
        monthVnd: nextPrice(),
        hourVnd: nextPrice(),
      };
      let previous = 0;
      for (let minutes = 60; minutes <= 40 * day; minutes += 60) {
        const { totalVnd } = rentalPrice(plan, minutes);
        if (totalVnd < previous) {
          expect.fail(
            `${JSON.stringify(plan)}: ${minutes} min costs ${totalVnd}, less than ${previous}`,
          );
        }
        previous = totalVnd;
      }
    }
  });

  it('rejects negative, fractional or longer-than-a-year durations', () => {
    expect(() => rentalPrice(lead, -1)).toThrow(RangeError);
    expect(() => rentalPrice(lead, 1.5)).toThrow(RangeError);
    expect(() => rentalPrice(lead, 367 * day)).toThrow(RangeError);
  });
});

describe('lateFee', () => {
  it('is free under an hour, then started hours, each late day capped', () => {
    expect(lateFee(lead, 3, 59)).toBe(0);
    expect(lateFee(lead, 3, 60)).toBe(30_000);
    expect(lateFee(lead, 3, 61)).toBe(60_000);
    expect(lateFee(lead, 3, 28 * 60)).toBe(150_000 + 4 * 30_000); // first late day capped, then 4 h
    expect(lateFee(lead, 3, 30 * 60)).toBe(150_000 + 150_000); // 6 h × 30k is capped at one day too
  });

  it('caps each late day at the day rate of the rental tier', () => {
    expect(lateFee(lead, 10, 24 * 60)).toBe(129_000); // 900,000 ÷ 7, rounded
  });
});
