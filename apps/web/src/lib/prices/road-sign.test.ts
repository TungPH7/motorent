import { MAX_DELIVERY_METERS } from '@motorent/contracts/delivery-fee';
import { describe, expect, it } from 'vitest';
import { roadSign } from './road-sign';

describe('roadSign', () => {
  it('says how far delivery is free, then the next three kilometres with their fee', () => {
    expect(roadSign({ freeDistanceMeters: 2_000, feePerKmVnd: 15_000 })).toEqual([
      { kind: 'upTo', freeKm: 2 },
      { kind: 'km', km: 3, feeVnd: 15_000 },
      { kind: 'km', km: 4, feeVnd: 30_000 },
      { kind: 'km', km: 5, feeVnd: 45_000 },
    ]);
  });

  it('starts at the first kilometre when every one is paid', () => {
    expect(roadSign({ freeDistanceMeters: 0, feePerKmVnd: 10_000 })).toEqual([
      { kind: 'km', km: 1, feeVnd: 10_000 },
      { kind: 'km', km: 2, feeVnd: 20_000 },
      { kind: 'km', km: 3, feeVnd: 30_000 },
    ]);
  });

  it('has one line when delivery is always free', () => {
    expect(roadSign({ freeDistanceMeters: 5_000, feePerKmVnd: 0 })).toEqual([{ kind: 'always' }]);
  });

  it('is empty until the shop has a rule', () => {
    expect(roadSign({ freeDistanceMeters: 0, feePerKmVnd: 0 })).toEqual([]);
  });

  it('skips a kilometre the rounding still lets go free, and counts part kilometres', () => {
    // 2 km is 400 m over: nothing to pay yet.
    expect(roadSign({ freeDistanceMeters: 1_600, feePerKmVnd: 15_000 })).toEqual([
      { kind: 'upTo', freeKm: 1.6 },
      { kind: 'km', km: 3, feeVnd: 15_000 },
      { kind: 'km', km: 4, feeVnd: 30_000 },
      { kind: 'km', km: 5, feeVnd: 45_000 },
    ]);
    expect(roadSign({ freeDistanceMeters: 2_500, feePerKmVnd: 15_000 })[1]).toEqual({
      kind: 'km',
      km: 3,
      feeVnd: 15_000,
    });
  });

  it('never asks for a distance the contracts call a typo', () => {
    expect(roadSign({ freeDistanceMeters: MAX_DELIVERY_METERS, feePerKmVnd: 15_000 })).toHaveLength(
      1,
    );
  });
});
