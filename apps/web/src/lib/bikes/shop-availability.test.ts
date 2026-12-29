import { describe, expect, it } from 'vitest';
import { bikeModelFixture } from '~/testing/msw/public-api';
import { shopAvailableToday } from './shop-availability';

const free = bikeModelFixture({ slug: 'free' });
const backLater = bikeModelFixture({
  slug: 'back-later',
  availability: { status: 'BACK_ON', availableFrom: '2026-12-15T02:00:00.000Z' },
});
const backToday = bikeModelFixture({
  slug: 'back-today',
  availability: { status: 'BACK_ON', availableFrom: '2026-12-13' },
});
const overdue = bikeModelFixture({
  slug: 'overdue',
  availability: { status: 'BACK_ON', availableFrom: null },
});
const inMaintenance = bikeModelFixture({
  slug: 'in-maintenance',
  availability: { status: 'MAINTENANCE', availableFrom: null },
});

describe('shopAvailableToday', () => {
  it('is true when one listed model has a bike today', () => {
    expect(shopAvailableToday([backLater, free, inMaintenance])).toBe(true);
  });

  it('is false when every model is back later or in maintenance', () => {
    expect(shopAvailableToday([backLater, inMaintenance])).toBe(false);
  });

  it('is false while guests still have the bikes, back today or overdue', () => {
    expect(shopAvailableToday([backToday, overdue])).toBe(false);
  });

  it('is false without models', () => {
    expect(shopAvailableToday([])).toBe(false);
  });
});
