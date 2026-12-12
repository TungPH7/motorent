import { describe, expect, it } from 'vitest';
import { shopSettingsFixture } from '~/testing/msw/handlers';
import { defaultHoldTimes } from './default-hold-times';

const hours = shopSettingsFixture.openingHours?.map((day) =>
  day.day === 'MON' ? { ...day, opensAt: '07:30' } : day,
);
const NOW = new Date('2026-12-20T20:00:00.000Z');

describe('defaultHoldTimes', () => {
  it('starts at the opening time of the day picked on the calendar, for one day', () => {
    expect(defaultHoldTimes(hours ?? null, '2026-12-21', NOW)).toEqual({
      pickupAt: '2026-12-21T00:30:00.000Z',
      returnAt: '2026-12-22T00:30:00.000Z',
    });
  });

  it("starts tomorrow on the shop's clock, not the device's", () => {
    // 20:00 UTC on Sunday 20 Dec: 15:00 Sunday in New York, already 03:00 Monday in Da Nang.
    expect(defaultHoldTimes(hours ?? null, null, NOW).pickupAt).toBe('2026-12-22T01:00:00.000Z');
  });

  it('keeps the opening time of a day the shop is closed', () => {
    const sunday = hours?.map((day) => (day.day === 'SUN' ? { ...day, opensAt: '09:00' } : day));
    expect(defaultHoldTimes(sunday ?? null, '2026-12-27', NOW).pickupAt).toBe(
      '2026-12-27T02:00:00.000Z',
    );
  });

  it('uses the default opening time until the owner sets the hours, and ignores a bad date', () => {
    expect(defaultHoldTimes(null, '21/12/2026', NOW).pickupAt).toBe('2026-12-22T01:00:00.000Z');
  });
});
