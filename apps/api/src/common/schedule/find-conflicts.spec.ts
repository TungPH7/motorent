import { contractBusyUntil, segmentsOnVehicle } from './find-conflicts';

describe('contractBusyUntil', () => {
  const now = new Date('2026-12-21T05:00:00.000Z');

  it('ends a rental at its expected return while that is still ahead', () => {
    const returnAt = new Date('2026-12-22T02:00:00.000Z');
    expect(contractBusyUntil(returnAt, now)).toEqual(returnAt);
  });

  it('keeps a rental past its return time busy until now: the bike is not back', () => {
    expect(contractBusyUntil(new Date('2026-12-20T02:00:00.000Z'), now)).toEqual(now);
  });
});

describe('segmentsOnVehicle', () => {
  const now = new Date('2026-12-21T05:00:00.000Z');
  const swapped = {
    pickupAt: new Date('2026-12-20T02:00:00.000Z'),
    returnAt: new Date('2026-12-23T02:00:00.000Z'),
    return: null,
    vehicleId: 'vehicle-2',
    swaps: [
      {
        swappedAt: new Date('2026-12-21T03:00:00.000Z'),
        fromVehicleId: 'vehicle-1',
        toVehicleId: 'vehicle-2',
      },
    ],
  };

  it('keeps the old bike of a swapped rental only until the swap', () => {
    expect(segmentsOnVehicle(swapped, 'vehicle-1', now)).toEqual([
      {
        vehicleId: 'vehicle-1',
        from: '2026-12-20T02:00:00.000Z',
        until: '2026-12-21T03:00:00.000Z',
      },
    ]);
  });

  it('keeps the new bike from the swap to the return', () => {
    expect(segmentsOnVehicle(swapped, 'vehicle-2', now)).toEqual([
      {
        vehicleId: 'vehicle-2',
        from: '2026-12-21T03:00:00.000Z',
        until: '2026-12-23T02:00:00.000Z',
      },
    ]);
  });
});
