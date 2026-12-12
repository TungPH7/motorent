import { holdIsOverdue, type Hold } from '@motorent/contracts/holds';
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
    contractId: row.contractId,
    note: row.note,
    cancelReason: row.cancelReason,
    overdue: holdIsOverdue({ status: row.status, pickupAt }, now),
    createdBy: row.createdBy,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}
