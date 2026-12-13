import { describe, expect, it } from 'vitest';
import { energyLabelKey } from './energy-label';

describe('energyLabelKey', () => {
  it('says battery for an electric bike and fuel for the others', () => {
    expect(energyLabelKey('ELECTRIC')).toBe('contracts.battery');
    expect(energyLabelKey('SCOOTER')).toBe('contracts.fuel');
    expect(energyLabelKey('MANUAL')).toBe('contracts.fuel');
  });
});
