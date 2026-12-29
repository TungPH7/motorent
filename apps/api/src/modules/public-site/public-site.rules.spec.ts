import { modelAvailability } from '@motorent/contracts/availability';
import type { PublicBikeUnit } from '@motorent/contracts/public-site';
import type { ScheduledRental } from '../../common/schedule/find-conflicts';
import { rentalIntervals, sortUnits } from './public-site.rules';

const unit = (plate: string, availability: PublicBikeUnit['availability']): PublicBikeUnit => ({
  plate,
  color: 'RED',
  modelYear: null,
  availability,
});
const free = (plate: string) => unit(plate, { status: 'AVAILABLE_TODAY', availableFrom: null });
const backOn = (plate: string, availableFrom: string | null) =>
  unit(plate, { status: 'BACK_ON', availableFrom });
const inShop = (plate: string) => unit(plate, { status: 'MAINTENANCE', availableFrom: null });

describe('sortUnits', () => {
  it('puts the free bikes first, then by the day each is back, then those in maintenance', () => {
    const units = [
      inShop('43T1-000.01'),
      backOn('43T1-000.02', '2027-01-09'),
      backOn('43T1-000.03', '2027-01-02'),
      free('43T1-000.04'),
    ];
    expect(sortUnits(units).map(({ plate }) => plate)).toEqual([
      '43T1-000.04',
      '43T1-000.03',
      '43T1-000.02',
      '43T1-000.01',
    ]);
  });

  it('puts an overdue bike after those with a date, before those in maintenance', () => {
    const units = [
      inShop('43T1-000.01'),
      backOn('43T1-000.03', null),
      backOn('43T1-000.02', null),
      backOn('43T1-000.04', '2027-01-09'),
      free('43T1-000.05'),
    ];
    expect(sortUnits(units).map(({ plate }) => plate)).toEqual([
      '43T1-000.05',
      '43T1-000.04',
      '43T1-000.02',
      '43T1-000.03',
      '43T1-000.01',
    ]);
  });

  it('orders equals by plate, and leaves the given list as it was', () => {
    const units = [
      inShop('43T1-000.06'),
      inShop('43T1-000.05'),
      backOn('43T1-000.04', '2027-01-02'),
      backOn('43T1-000.03', '2027-01-02'),
      free('43T1-000.02'),
      free('43T1-000.01'),
    ];
    const given = [...units];
    expect(sortUnits(units).map(({ plate }) => plate)).toEqual([
      '43T1-000.01',
      '43T1-000.02',
      '43T1-000.03',
      '43T1-000.04',
      '43T1-000.05',
      '43T1-000.06',
    ]);
    expect(units).toEqual(given);
  });
});

describe('rentalIntervals', () => {
  const now = new Date('2026-12-21T05:00:00.000Z');
  const pickupAt = new Date('2026-12-20T02:00:00.000Z');
  const rental = (overrides: Partial<ScheduledRental> = {}): ScheduledRental => ({
    pickupAt,
    returnAt: new Date('2026-12-23T02:00:00.000Z'),
    return: null,
    vehicleId: 'vehicle-1',
    swaps: [],
    ...overrides,
  });

  it('has the bike with the guest until the agreed return time', () => {
    const { returnAt } = rental();
    expect(rentalIntervals(rental(), now)).toEqual([
      { vehicleId: 'vehicle-1', from: pickupAt, until: returnAt, withGuest: true },
    ]);
  });

  it('keeps the agreed return time of a late rental, which has passed', () => {
    const returnAt = new Date('2026-12-21T04:55:00.000Z');
    expect(rentalIntervals(rental({ returnAt }), now)).toEqual([
      { vehicleId: 'vehicle-1', from: pickupAt, until: returnAt, withGuest: true },
    ]);
  });

  it('has only the bike of the last swap with the guest, also one the guest had before', () => {
    const first = new Date('2026-12-20T09:00:00.000Z');
    const second = new Date('2026-12-21T03:00:00.000Z');
    const swaps = [
      { swappedAt: first, fromVehicleId: 'vehicle-1', toVehicleId: 'vehicle-2' },
      { swappedAt: second, fromVehicleId: 'vehicle-2', toVehicleId: 'vehicle-1' },
    ];
    expect(rentalIntervals(rental({ swaps }), now)).toEqual([
      { vehicleId: 'vehicle-1', from: pickupAt, until: first, withGuest: false },
      { vehicleId: 'vehicle-2', from: first, until: second, withGuest: false },
      { vehicleId: 'vehicle-1', from: second, until: rental().returnAt, withGuest: true },
    ]);
  });

  describe('for a contract saved before its pickup time', () => {
    const hours = (count: number) => new Date(now.getTime() + count * 3_600_000);
    const saved = (from: Date, returnAt: Date) =>
      rentalIntervals(rental({ pickupAt: from, returnAt }), now);
    const statusOf = (busy: ReturnType<typeof rentalIntervals>) =>
      modelAvailability({ vehicles: [{ technicalStatus: 'AVAILABLE', busy }], now });

    it('has the bike with the guest at once', () => {
      expect(saved(hours(0.5), hours(5))).toEqual([
        { vehicleId: 'vehicle-1', from: hours(0.5), until: hours(5), withGuest: true },
      ]);
    });

    it('is back today for a pickup in half an hour and a return today', () => {
      expect(statusOf(saved(hours(0.5), hours(5)))).toEqual({
        status: 'BACK_ON',
        availableFrom: '2026-12-21',
      });
    });

    it('is not free today for a pickup more than a rental day ahead', () => {
      expect(statusOf(saved(hours(30), hours(54)))).toEqual({
        status: 'BACK_ON',
        availableFrom: '2026-12-23',
      });
    });
  });
});
