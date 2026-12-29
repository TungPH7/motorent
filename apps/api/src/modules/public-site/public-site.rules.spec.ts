import type { PublicBikeUnit } from '@motorent/contracts/public-site';
import { sortUnits } from './public-site.rules';

const unit = (plate: string, availability: PublicBikeUnit['availability']): PublicBikeUnit => ({
  plate,
  color: 'RED',
  modelYear: null,
  availability,
});
const free = (plate: string) => unit(plate, { status: 'AVAILABLE_TODAY', availableFrom: null });
const backOn = (plate: string, availableFrom: string) =>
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
