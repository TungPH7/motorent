import { ConflictException, UnprocessableEntityException } from '@nestjs/common';
import { ERROR_CODES } from '@motorent/contracts/errors';
import type { BikeModel, Vehicle } from '@motorent/contracts/fleet';
import { notFound } from '../../common/errors/http-errors';
import { toCalendarDate } from '../../common/lib/calendar-date';
import type {
  BikeModel as BikeModelRow,
  Vehicle as VehicleRow,
} from '../../generated/prisma/client';

interface Reference {
  isActive: boolean;
}

/** The model and the location a vehicle points at must exist. */
export function assertReferencesExist(
  model: Reference | null,
  location: Reference | null,
): asserts model is Reference {
  if (!model) throw notFound('No such bike model.');
  if (!location) throw notFound('No such location.');
}

/** A vehicle in use can only sit on a model and a location that are in use. */
export function assertActiveReferences(model: Reference | null, location: Reference | null): void {
  assertReferencesExist(model, location);
  const errors = [
    ...(model.isActive ? [] : [{ field: 'bikeModelId', message: ERROR_CODES.REFERENCE_INACTIVE }]),
    ...(location?.isActive
      ? []
      : [{ field: 'locationId', message: ERROR_CODES.REFERENCE_INACTIVE }]),
  ];
  if (errors.length > 0) {
    throw new UnprocessableEntityException({
      code: ERROR_CODES.REFERENCE_INACTIVE,
      message: 'The bike model or the location is no longer in use.',
      errors,
    });
  }
}

export function slugTaken(): ConflictException {
  return new ConflictException({
    code: ERROR_CODES.CONFLICT_SLUG_TAKEN,
    message: 'Another bike model has this slug.',
    errors: [{ field: 'slug', message: ERROR_CODES.CONFLICT_SLUG_TAKEN }],
  });
}

export function plateTaken(): ConflictException {
  return new ConflictException({
    code: ERROR_CODES.CONFLICT_PLATE_TAKEN,
    message: 'Another vehicle has this plate.',
    errors: [{ field: 'plate', message: ERROR_CODES.CONFLICT_PLATE_TAKEN }],
  });
}

export function toBikeModel(row: BikeModelRow): BikeModel {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    type: row.type,
    licenseClass: row.licenseClass,
    engineCc: row.engineCc,
    motorWatts: row.motorWatts,
    topSpeedKmh: row.topSpeedKmh,
    storageLiters: row.storageLiters,
    seatHeightMm: row.seatHeightMm,
    weightKg: row.weightKg,
    rangeKm: row.rangeKm,
    dayVnd: row.dayVnd,
    weekVnd: row.weekVnd,
    monthVnd: row.monthVnd,
    hourVnd: row.hourVnd,
    depositVnd: row.depositVnd,
    islandLandmark: row.islandLandmark,
    isActive: row.isActive,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function toVehicle(row: VehicleRow): Vehicle {
  return {
    id: row.id,
    plate: row.plate,
    bikeModelId: row.bikeModelId,
    locationId: row.locationId,
    color: row.color,
    modelYear: row.modelYear,
    purchasedOn: toCalendarDate(row.purchasedOn),
    purchaseCondition: row.purchaseCondition,
    warrantyUntil: row.warrantyUntil ? toCalendarDate(row.warrantyUntil) : null,
    odometerKm: row.odometerKm,
    technicalStatus: row.technicalStatus,
    isActive: row.isActive,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}
