import { describe, expect, it } from 'vitest';
import { bikeModelFixture } from '~/testing/msw/public-api';
import { cheapestDayVnd } from './cheapest-day-price';

describe('cheapestDayVnd', () => {
  it('is the lowest day price of the listed models', () => {
    expect(
      cheapestDayVnd([
        bikeModelFixture({ slug: 'a', dayVnd: 180_000 }),
        bikeModelFixture({ slug: 'b', dayVnd: 150_000 }),
      ]),
    ).toBe(150_000);
  });

  it('leaves out a model without a day price, and is null without any', () => {
    expect(
      cheapestDayVnd([
        bikeModelFixture({ slug: 'a', dayVnd: 0 }),
        bikeModelFixture({ slug: 'b', dayVnd: 200_000 }),
      ]),
    ).toBe(200_000);
    expect(cheapestDayVnd([bikeModelFixture({ dayVnd: 0 })])).toBeNull();
    expect(cheapestDayVnd([])).toBeNull();
  });
});
