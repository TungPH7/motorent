import { afterEach, describe, expect, it, vi } from 'vitest';
import type { z } from 'zod';
import {
  createBikeModelRequestSchema,
  createVehicleRequestSchema,
  ISLAND_LANDMARKS,
  MODEL_YEAR_MIN,
  plateKey,
  plateSchema,
  updateBikeModelRequestSchema,
  updateVehicleRequestSchema,
} from './fleet.js';

/** The `params.key` of every custom issue, which the UI translates as `validation.<key>`. */
function issueKeys(result: z.ZodSafeParseResult<unknown>): string[] {
  if (result.success) return [];
  return result.error.issues.flatMap((issue) => {
    const key = (issue as { params?: { key?: unknown } }).params?.key;
    return typeof key === 'string' ? [key] : [];
  });
}

const lead = {
  name: 'Honda Lead',
  slug: 'honda-lead',
  type: 'SCOOTER',
  licenseClass: 'A1',
  engineCc: 125,
  motorWatts: null,
  topSpeedKmh: 90,
  storageLiters: 37,
  seatHeightMm: 760,
  weightKg: 113,
  rangeKm: null,
  dayVnd: 150_000,
  weekVnd: 900_000,
  monthVnd: 2_500_000,
  hourVnd: 30_000,
  depositVnd: 2_000_000,
  islandLandmark: null,
};

const evo = {
  ...lead,
  name: 'VinFast Evo',
  type: 'ELECTRIC',
  licenseClass: 'NONE',
  engineCc: null,
  motorWatts: 1_500,
  rangeKm: 80,
};

const vehicle = {
  plate: '43B1-234.56',
  bikeModelId: 'cmodel1',
  locationId: 'clocation1',
  color: 'WHITE',
  modelYear: null,
  purchasedOn: '2026-11-02',
  purchaseCondition: 'NEW',
  warrantyUntil: '2029-11-02',
  odometerKm: 120,
  technicalStatus: 'AVAILABLE',
};

describe('plate', () => {
  it('normalises a plate typed on a phone', () => {
    expect(plateSchema.parse('  43b1 234.56 ')).toBe('43B1 234.56');
    expect(plateSchema.parse('43b1   234.56')).toBe('43B1 234.56');
    expect(plateKey('43b1 234.56')).toBe(plateKey('43B1-234.56'));
  });

  it('rejects a plate without a digit or with odd characters', () => {
    expect(plateSchema.safeParse('ABCD').success).toBe(false);
    expect(plateSchema.safeParse('43B1/23456').success).toBe(false);
    expect(plateSchema.safeParse('4').success).toBe(false);
  });
});

describe('bike model', () => {
  it('accepts a scooter with cc and no range', () => {
    expect(createBikeModelRequestSchema.parse(lead)).toMatchObject({
      name: 'Honda Lead',
      engineCc: 125,
    });
  });

  it('accepts an electric model with watts and range', () => {
    expect(createBikeModelRequestSchema.safeParse(evo).success).toBe(true);
  });

  it('needs watts, not cc, for an electric model', () => {
    const result = createBikeModelRequestSchema.safeParse({
      ...evo,
      motorWatts: null,
      engineCc: 110,
    });
    expect(issueKeys(result).sort()).toEqual(['electricHasNoCc', 'electricNeedsWatts']);
  });

  it('needs cc, no watts and no range, for a fuel model', () => {
    const result = createBikeModelRequestSchema.safeParse({
      ...lead,
      engineCc: null,
      motorWatts: 1_000,
      rangeKm: 200,
    });
    expect(issueKeys(result).sort()).toEqual([
      'fuelHasNoWatts',
      'fuelNeedsCc',
      'rangeOnlyElectric',
    ]);
  });

  it('rejects a negative, zero or fractional price, but allows no deposit', () => {
    expect(createBikeModelRequestSchema.safeParse({ ...lead, dayVnd: -1 }).success).toBe(false);
    expect(createBikeModelRequestSchema.safeParse({ ...lead, dayVnd: 1.5 }).success).toBe(false);
    expect(createBikeModelRequestSchema.safeParse({ ...lead, hourVnd: 0 }).success).toBe(false);
    expect(createBikeModelRequestSchema.safeParse({ ...lead, depositVnd: 0 }).success).toBe(true);
  });

  it('needs a month price at least the week price', () => {
    const result = createBikeModelRequestSchema.safeParse({ ...lead, monthVnd: 800_000 });
    expect(issueKeys(result)).toEqual(['monthBelowWeek']);
    expect(result.error?.issues[0]?.path).toEqual(['monthVnd']);
    expect(createBikeModelRequestSchema.safeParse({ ...lead, monthVnd: 900_000 }).success).toBe(
      true,
    );
    expect(
      updateBikeModelRequestSchema.safeParse({ ...lead, monthVnd: 800_000, isActive: true })
        .success,
    ).toBe(false);
  });

  it('bike model needs islandLandmark: null or one of ISLAND_LANDMARKS', () => {
    const without: Record<string, unknown> = { ...lead };
    delete without.islandLandmark;
    expect(createBikeModelRequestSchema.safeParse(without).success).toBe(false);
    for (const islandLandmark of [null, ...ISLAND_LANDMARKS]) {
      const result = createBikeModelRequestSchema.safeParse({ ...lead, islandLandmark });
      expect(result.success).toBe(true);
    }
  });

  it('refuses an unknown landmark', () => {
    const result = createBikeModelRequestSchema.safeParse({
      ...lead,
      islandLandmark: 'EIFFEL_TOWER',
    });
    expect(result.error?.issues[0]?.path).toEqual(['islandLandmark']);
  });

  it('rejects unknown fields, and an update must say whether the model is in use', () => {
    expect(createBikeModelRequestSchema.safeParse({ ...lead, color: 'red' }).success).toBe(false);
    expect(updateBikeModelRequestSchema.safeParse(lead).success).toBe(false);
    expect(updateBikeModelRequestSchema.safeParse({ ...lead, isActive: false }).success).toBe(true);
  });
});

describe('vehicle', () => {
  it('accepts a vehicle and normalises its plate', () => {
    expect(createVehicleRequestSchema.parse({ ...vehicle, plate: '43b1-234.56' }).plate).toBe(
      '43B1-234.56',
    );
  });

  it('leaves the technical status out of a full update: only its own switch changes it', () => {
    const edit: Record<string, unknown> = { ...vehicle, isActive: true };
    delete edit.technicalStatus;
    expect(updateVehicleRequestSchema.safeParse(edit).success).toBe(true);
    expect(updateVehicleRequestSchema.safeParse({ ...vehicle, isActive: true }).success).toBe(
      false,
    );
  });

  it('rejects a warranty that ends before the purchase', () => {
    const result = createVehicleRequestSchema.safeParse({
      ...vehicle,
      warrantyUntil: '2026-01-01',
    });
    expect(issueKeys(result)).toEqual(['warrantyBeforePurchase']);
  });

  it('accepts no warranty, and rejects a date that does not exist', () => {
    expect(createVehicleRequestSchema.safeParse({ ...vehicle, warrantyUntil: null }).success).toBe(
      true,
    );
    expect(
      createVehicleRequestSchema.safeParse({ ...vehicle, purchasedOn: '2026-02-30' }).success,
    ).toBe(false);
  });
});

describe('vehicle colour and model year', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  const parse = (change: Record<string, unknown>) =>
    createVehicleRequestSchema.safeParse({ ...vehicle, ...change });

  it('takes a fixed colour, never typed words', () => {
    expect(parse({ color: 'RED' }).success).toBe(true);
    expect(parse({ color: 'Đỏ' }).success).toBe(false);
  });

  it('takes no year, or one from 1990 to next year', () => {
    vi.useFakeTimers({ now: new Date('2026-06-15T05:00:00.000Z') });
    for (const modelYear of [null, MODEL_YEAR_MIN, 2027]) {
      expect(parse({ modelYear }).success).toBe(true);
    }
    for (const modelYear of [1989, 2028]) {
      const result = parse({ modelYear });
      expect(issueKeys(result)).toEqual(['modelYearRange']);
      expect(result.error?.issues[0]?.path).toEqual(['modelYear']);
    }
    expect(parse({ modelYear: 2020.5 }).success).toBe(false);
  });

  it("reads the current year when it validates, on the shop's clock", () => {
    // 31 December 18:00 UTC is already 1 January in Da Nang.
    vi.useFakeTimers({ now: new Date('2030-12-31T18:00:00.000Z') });
    expect(parse({ modelYear: 2032 }).success).toBe(true);
    expect(parse({ modelYear: 2033 }).success).toBe(false);
  });

  it('needs the year field on a new vehicle', () => {
    const without: Record<string, unknown> = { ...vehicle };
    delete without.modelYear;
    expect(createVehicleRequestSchema.safeParse(without).success).toBe(false);
  });
});
