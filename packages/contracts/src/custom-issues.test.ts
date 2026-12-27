import { describe, expect, it } from 'vitest';
import { bikeModelInputSchema } from './fleet.js';
import { openingHoursSchema, WEEKDAYS } from './settings.js';

/**
 * A custom rule names its message with `params.key` only: the api sends the key, and each app
 * translates it with its own zod error map, which a fixed `message` would bypass.
 */
describe('custom issues', () => {
  it('carry params.key and leave the message to the error map', () => {
    const hours = WEEKDAYS.map((day) => ({
      day,
      closed: false,
      opensAt: '08:00',
      closesAt: '07:00',
    }));
    const [issue] = openingHoursSchema.safeParse(hours).error?.issues ?? [];
    expect(issue).toMatchObject({ params: { key: 'closesBeforeOpens' } });
    expect(issue?.message).not.toBe('closesBeforeOpens');

    const electric = bikeModelInputSchema.safeParse({
      name: 'Evo',
      slug: 'evo',
      type: 'ELECTRIC',
      licenseClass: 'NONE',
      engineCc: null,
      motorWatts: null,
      topSpeedKmh: null,
      storageLiters: null,
      seatHeightMm: null,
      weightKg: null,
      rangeKm: null,
      dayVnd: 1,
      weekVnd: 1,
      monthVnd: 1,
      hourVnd: 1,
      depositVnd: 1,
      islandLandmark: null,
    });
    const [spec] = electric.error?.issues ?? [];
    expect(spec).toMatchObject({ params: { key: 'electricNeedsWatts' } });
    expect(spec?.message).not.toBe('electricNeedsWatts');
  });
});
