import { NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import type {
  BikeModel as BikeModelRow,
  Vehicle as VehicleRow,
} from '../../generated/prisma/client';
import { fromCalendarDate } from '../../common/lib/calendar-date';
import { assertActiveReferences, toBikeModel, toVehicle } from './fleet.rules';

const active = { isActive: true };
const retired = { isActive: false };

function responseOf(error: unknown): unknown {
  return error instanceof Error && 'getResponse' in error
    ? (error as { getResponse: () => unknown }).getResponse()
    : undefined;
}

describe('assertActiveReferences', () => {
  it('passes when the model and the location are in use', () => {
    expect(() => assertActiveReferences(active, active)).not.toThrow();
  });

  it('is NOT_FOUND when either is missing', () => {
    expect(() => assertActiveReferences(null, active)).toThrow(NotFoundException);
    expect(() => assertActiveReferences(active, null)).toThrow(NotFoundException);
  });

  it('is REFERENCE_INACTIVE on the field of whatever was retired', () => {
    let caught: unknown;
    try {
      assertActiveReferences(retired, retired);
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(UnprocessableEntityException);
    expect(responseOf(caught)).toMatchObject({
      code: 'REFERENCE_INACTIVE',
      errors: [{ field: 'bikeModelId' }, { field: 'locationId' }],
    });
  });
});

describe('row mapping', () => {
  const at = new Date('2026-12-12T01:02:03.000Z');

  it('maps a vehicle with calendar dates as YYYY-MM-DD', () => {
    const row: VehicleRow = {
      id: 'v1',
      plate: '43B1-234.56',
      plateKey: '43B123456',
      activePlateKey: '43B123456',
      bikeModelId: 'm1',
      locationId: 'l1',
      color: 'WHITE',
      modelYear: null,
      purchasedOn: fromCalendarDate('2026-11-02'),
      purchaseCondition: 'NEW',
      warrantyUntil: null,
      odometerKm: 120,
      technicalStatus: 'AVAILABLE',
      isActive: true,
      createdAt: at,
      updatedAt: at,
    };
    expect(toVehicle(row)).toEqual({
      id: 'v1',
      plate: '43B1-234.56',
      bikeModelId: 'm1',
      locationId: 'l1',
      color: 'WHITE',
      modelYear: null,
      purchasedOn: '2026-11-02',
      purchaseCondition: 'NEW',
      warrantyUntil: null,
      odometerKm: 120,
      technicalStatus: 'AVAILABLE',
      isActive: true,
      createdAt: '2026-12-12T01:02:03.000Z',
      updatedAt: '2026-12-12T01:02:03.000Z',
    });
  });

  it('maps a bike model with ISO timestamps', () => {
    const row: BikeModelRow = {
      id: 'm1',
      name: 'Honda Lead',
      slug: 'honda-lead',
      type: 'SCOOTER',
      licenseClass: 'A1',
      engineCc: 125,
      motorWatts: null,
      topSpeedKmh: null,
      storageLiters: null,
      seatHeightMm: null,
      weightKg: null,
      rangeKm: null,
      dayVnd: 150_000,
      weekVnd: 900_000,
      monthVnd: 2_500_000,
      hourVnd: 30_000,
      depositVnd: 2_000_000,
      islandLandmark: null,
      isActive: true,
      createdAt: at,
      updatedAt: at,
    };
    expect(toBikeModel(row)).toMatchObject({
      id: 'm1',
      engineCc: 125,
      createdAt: '2026-12-12T01:02:03.000Z',
    });
  });
});
