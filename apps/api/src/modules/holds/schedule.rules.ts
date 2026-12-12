import {
  BadRequestException,
  ConflictException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { ERROR_CODES } from '@motorent/contracts/errors';
import {
  holdIsOverdue,
  type Hold,
  type HoldDeliveryInput,
  type ScheduleConflict,
} from '@motorent/contracts/holds';
import { Prisma } from '../../generated/prisma/client';

/** What a hold is read with: the bike and its model, the guest, and who took it. */
export const HOLD_INCLUDE = {
  vehicle: {
    select: {
      id: true,
      plate: true,
      bikeModelId: true,
      technicalStatus: true,
      bikeModel: { select: { name: true } },
    },
  },
  customer: { select: { id: true, fullName: true, phone: true, phoneHasWhatsApp: true } },
  createdBy: { select: { id: true, displayName: true } },
} satisfies Prisma.HoldInclude;

export type HoldWithRelations = Prisma.HoldGetPayload<{ include: typeof HOLD_INCLUDE }>;

export interface ScheduleQuery {
  vehicleId: string;
  pickupAt: Date;
  returnAt: Date;
  /** The hold being edited, which never clashes with itself. */
  excludeHoldId: string | null;
}

/**
 * Why the bike may not be free over the time asked: other holds still held over any part of it (the
 * same rule as `intervalsOverlap`), and maintenance. Plan 4 adds contracts here.
 */
export async function findConflicts(
  tx: Prisma.TransactionClient,
  query: ScheduleQuery,
): Promise<ScheduleConflict[]> {
  const [holds, vehicle] = await Promise.all([
    tx.hold.findMany({
      where: {
        vehicleId: query.vehicleId,
        status: 'HELD',
        pickupAt: { lt: query.returnAt },
        returnAt: { gt: query.pickupAt },
        ...(query.excludeHoldId === null ? {} : { id: { not: query.excludeHoldId } }),
      },
      include: { customer: { select: { fullName: true } } },
      orderBy: { pickupAt: 'asc' },
    }),
    tx.vehicle.findUnique({
      where: { id: query.vehicleId },
      select: { technicalStatus: true },
    }),
  ]);
  return [
    ...holds.map((hold): ScheduleConflict => ({
      kind: 'HOLD',
      holdId: hold.id,
      customerName: hold.customer.fullName,
      pickupAt: hold.pickupAt.toISOString(),
      returnAt: hold.returnAt.toISOString(),
    })),
    ...(vehicle?.technicalStatus === 'IN_MAINTENANCE' ? [{ kind: 'MAINTENANCE' as const }] : []),
  ];
}

export function toHold(row: HoldWithRelations, now: Date): Hold {
  const pickupAt = row.pickupAt.toISOString();
  return {
    id: row.id,
    status: row.status,
    vehicle: {
      id: row.vehicle.id,
      plate: row.vehicle.plate,
      bikeModelId: row.vehicle.bikeModelId,
      bikeModelName: row.vehicle.bikeModel.name,
      technicalStatus: row.vehicle.technicalStatus,
    },
    customer: row.customer,
    pickupAt,
    returnAt: row.returnAt.toISOString(),
    delivery:
      row.deliveryAddress === null
        ? null
        : {
            address: row.deliveryAddress,
            distanceMeters: row.deliveryDistanceMeters ?? 0,
            routedDistanceMeters: row.routedDistanceMeters,
            estimateId: row.deliveryEstimateId,
          },
    // Holds become contracts in plan 4 task 3, which stores the link; none has one before.
    contractId: null,
    note: row.note,
    cancelReason: row.cancelReason,
    overdue: holdIsOverdue({ status: row.status, pickupAt }, now),
    createdBy: row.createdBy,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function scheduleConflict(): ConflictException {
  return new ConflictException({
    code: ERROR_CODES.SCHEDULE_CONFLICT,
    message: 'The bike is not free over this time; confirm to hold it anyway.',
  });
}

export function holdClosed(): ConflictException {
  return new ConflictException({
    code: ERROR_CODES.HOLD_CLOSED,
    message: 'The hold is cancelled or already a contract.',
  });
}

export function vehicleInactive(): UnprocessableEntityException {
  return new UnprocessableEntityException({
    code: ERROR_CODES.REFERENCE_INACTIVE,
    message: 'The vehicle is no longer in use.',
    errors: [{ field: 'vehicleId', message: ERROR_CODES.REFERENCE_INACTIVE }],
  });
}

/**
 * The service distance of the estimate a delivery cites. The estimate must be for this address and
 * measured from the location of the bike; the client's own number is never taken as the service's.
 */
export async function citedDistance(
  tx: Prisma.TransactionClient,
  delivery: HoldDeliveryInput | null,
  locationId: string,
): Promise<number | null> {
  if (delivery === null || delivery.estimateId === null) return null;
  const estimate = await tx.deliveryEstimate.findUnique({ where: { id: delivery.estimateId } });
  if (!estimate || estimate.locationId !== locationId || estimate.address !== delivery.address) {
    throw new BadRequestException({
      code: ERROR_CODES.VALIDATION_FAILED,
      errors: [{ field: 'delivery.estimateId', message: 'estimateMismatch' }],
    });
  }
  return estimate.distanceMeters;
}
