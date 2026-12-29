import { describe, expect, it } from 'vitest';
import { bikeUnitFixture } from '~/testing/msw/public-api';
import { unitOrder, type ListedUnit } from './unit-order';

const FREE = { status: 'AVAILABLE_TODAY', availableFrom: null } as const;
const FIXING = { status: 'MAINTENANCE', availableFrom: null } as const;
const back = (availableFrom: string | null) => ({ status: 'BACK_ON', availableFrom }) as const;

/** The bikes in the order given, named by their plates. */
const order = (units: Record<string, Partial<ListedUnit>>) =>
  unitOrder(
    Object.entries(units).map(([plate, unit]): ListedUnit => ({
      ...bikeUnitFixture(),
      plate,
      ...unit,
    })),
  ).map(({ plate }) => plate);

describe('unitOrder', () => {
  it('puts the free bikes first, then by return day, then the overdue, then those in maintenance', () => {
    expect(
      order({
        fixing: { availability: FIXING },
        overdue: { availability: back(null) },
        later: { availability: back('2027-01-05') },
        today: { availability: back('2026-12-29') },
        free: { availability: FREE },
      }),
    ).toEqual(['free', 'today', 'later', 'overdue', 'fixing']);
  });

  it('keeps free bikes of one colour together, the newest first', () => {
    expect(
      order({
        black: { color: 'BLACK', modelYear: 2023 },
        redOld: { color: 'RED', modelYear: 2023 },
        redNew: { color: 'RED', modelYear: 2025 },
        green: { color: 'GREEN', modelYear: 2025 },
        blue: { color: 'BLUE', modelYear: 2024 },
      }),
    ).toEqual(['redNew', 'redOld', 'green', 'blue', 'black']);
  });

  it('puts a bike of unknown year after the others of its colour', () => {
    expect(
      order({
        unknown: { color: 'RED', modelYear: null },
        known: { color: 'RED', modelYear: 2019 },
      }),
    ).toEqual(['known', 'unknown']);
  });

  it('keeps bikes without a colour together too', () => {
    expect(
      order({
        plainOld: { color: null, modelYear: 2021 },
        red: { color: 'RED', modelYear: 2024 },
        plainNew: { color: null, modelYear: 2025 },
      }),
    ).toEqual(['plainNew', 'plainOld', 'red']);
  });

  it('keeps the order of the api between equals, and leaves the list it got alone', () => {
    const units = [
      bikeUnitFixture({ plate: 'b', availability: FIXING }),
      bikeUnitFixture({ plate: 'a', availability: FIXING }),
      bikeUnitFixture({ plate: 'c' }),
    ];
    expect(unitOrder(units).map(({ plate }) => plate)).toEqual(['c', 'b', 'a']);
    expect(units.map(({ plate }) => plate)).toEqual(['b', 'a', 'c']);
    expect(unitOrder([])).toEqual([]);
  });
});
