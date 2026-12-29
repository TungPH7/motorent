import type { RatePlan } from '@motorent/contracts/pricing';
import { describe, expect, it } from 'vitest';
import { LATE_EXAMPLE_HOURS, LATE_EXAMPLE_MINUTES, lateDial } from './late-dial';

const evo: RatePlan = { dayVnd: 150_000, weekVnd: 900_000, monthVnd: 2_500_000, hourVnd: 30_000 };

describe('lateDial', () => {
  it('takes a return 2 h 20 min late as its example: 3 started hours', () => {
    expect(LATE_EXAMPLE_MINUTES).toBe(140);
    expect(LATE_EXAMPLE_HOURS).toBe(3);
  });

  it('charges an Evo rented 4 days by the hour up to the fourth hour', () => {
    expect(lateDial(evo, 4)).toEqual({
      dayVnd: 150_000,
      paidUntilHour: 4,
      exampleVnd: 90_000,
      capped: false,
    });
  });

  it('caps an Evo rented 45 days at a month day, from after the second hour', () => {
    expect(lateDial(evo, 45)).toEqual({
      dayVnd: 83_000,
      paidUntilHour: 2,
      exampleVnd: 83_000,
      capped: true,
    });
  });

  it('is not capped when the hours add up to exactly one day', () => {
    expect(lateDial({ ...evo, hourVnd: 50_000 }, 4)).toMatchObject({
      paidUntilHour: 2,
      exampleVnd: 150_000,
      capped: false,
    });
  });

  it('charges all 24 hours by the hour when they never reach a day', () => {
    expect(lateDial({ ...evo, hourVnd: 5_000 }, 4)).toMatchObject({
      dayVnd: 150_000,
      paidUntilHour: 24,
      exampleVnd: 15_000,
    });
  });

  it('charges no hour by the hour when the first one already costs a day', () => {
    expect(lateDial({ ...evo, hourVnd: 150_000 }, 4)).toEqual({
      dayVnd: 150_000,
      paidUntilHour: 0,
      exampleVnd: 150_000,
      capped: true,
    });
  });

  it('is null without an hour price or a total for those days', () => {
    expect(lateDial({ ...evo, hourVnd: 0 }, 4)).toBeNull();
    expect(lateDial({ ...evo, dayVnd: 0 }, 4)).toBeNull();
    expect(lateDial({ ...evo, weekVnd: 0, monthVnd: 0 }, 45)).toBeNull();
  });
});
