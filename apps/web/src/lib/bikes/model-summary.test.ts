import { createTranslator } from 'next-intl';
import { describe, expect, it } from 'vitest';
import { bikeModelFixture } from '~/testing/msw/public-api';
import { MESSAGES } from '~/testing/render';
import { modelSummary } from './model-summary';

const t = createTranslator({ locale: 'en', messages: MESSAGES.en, namespace: 'bikes' });
const NO_SPECS = {
  engineCc: null,
  motorWatts: null,
  topSpeedKmh: null,
  storageLiters: null,
  seatHeightMm: null,
  weightKg: null,
  rangeKm: null,
};

describe('modelSummary', () => {
  it('describes a scooter by its engine, storage and seat', () => {
    const lead = bikeModelFixture({
      ...NO_SPECS,
      engineCc: 125,
      storageLiters: 37,
      seatHeightMm: 760,
    });
    expect(modelSummary(lead, 'en', t)).toBe(
      'Honda Lead — scooter: 125 cc engine, 37 L storage, seat height 760 mm.',
    );
  });

  it('describes an electric bike by its motor and range', () => {
    const evo = bikeModelFixture({
      ...NO_SPECS,
      name: 'VinFast Evo',
      type: 'ELECTRIC',
      motorWatts: 2000,
      topSpeedKmh: 49,
      rangeKm: 200,
    });
    expect(modelSummary(evo, 'en', t)).toBe(
      'VinFast Evo — electric scooter: 2,000 W motor, top speed 49 km/h, about 200 km per charge.',
    );
  });

  it('leaves out what is missing and never prints null', () => {
    const bare = modelSummary(bikeModelFixture(NO_SPECS), 'en', t);
    expect(bare).toBe('Honda Lead — scooter.');
    expect(bare).not.toMatch(/null|NaN|undefined/);
  });
});
