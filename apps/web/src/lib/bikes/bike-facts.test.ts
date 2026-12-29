import { createTranslator } from 'next-intl';
import { describe, expect, it } from 'vitest';
import en from '../../../messages/en.json';
import { bikeModelFixture } from '~/testing/msw/public-api';
import { bikeFacts } from './bike-facts';

const t = createTranslator({ locale: 'en', messages: en, namespace: 'bikes.facts' });
const facts = (overrides: Parameters<typeof bikeModelFixture>[0]) =>
  bikeFacts(bikeModelFixture(overrides), t);

describe('bikeFacts', () => {
  it('says how a bike rides, in a few words each', () => {
    expect(
      facts({
        type: 'ELECTRIC',
        engineCc: null,
        motorWatts: 1_500,
        topSpeedKmh: 70,
        storageLiters: 12,
      }),
    ).toEqual(['Twist and go', 'Electric, 1,500 W', 'Up to 70 km/h', '12 L under the seat']);
    expect(facts({ type: 'SCOOTER' })[1]).toBe('Petrol, 125 cc');
  });

  it('leaves out what the shop has not filled in', () => {
    const unknown = { engineCc: null, motorWatts: null, topSpeedKmh: null, storageLiters: null };
    expect(facts({ type: 'ELECTRIC', ...unknown })).toEqual(['Twist and go', 'Electric']);
    expect(facts({ type: 'SCOOTER', ...unknown })).toEqual(['Twist and go', 'Petrol']);
    expect(facts({ type: 'MANUAL', ...unknown })).toEqual(['Foot gears', 'Petrol']);
  });

  it('promises no clutch only on a small bike with foot gears', () => {
    expect(facts({ type: 'MANUAL', engineCc: 114 })[0]).toBe('Foot gears, no clutch');
    expect(facts({ type: 'MANUAL', engineCc: 150 })[0]).toBe('Foot gears');
  });
});
