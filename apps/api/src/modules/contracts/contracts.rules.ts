import { ConflictException, UnprocessableEntityException } from '@nestjs/common';
import { contractIsOverdue, type Contract } from '@motorent/contracts/contracts';
import { ERROR_CODES } from '@motorent/contracts/errors';
import { missingPhotoKinds, type PhotoKind } from '@motorent/contracts/photos';
import type { Prisma } from '../../generated/prisma/client';

const PERSON = { select: { id: true, displayName: true } } as const;

/** What a contract is read with: the guest, riders, bike and model, money and its hold. */
export const CONTRACT_INCLUDE = {
  location: { select: { id: true, name: true } },
  customer: {
    select: { id: true, fullName: true, phone: true, documentType: true, documentNumber: true },
  },
  drivers: {
    include: { driver: { select: { id: true, fullName: true, licenseClass: true } } },
  },
  vehicle: {
    select: {
      id: true,
      plate: true,
      bikeModelId: true,
      bikeModel: { select: { name: true, licenseClass: true } },
    },
  },
  adjustments: { orderBy: { createdAt: 'asc' } },
  payments: { include: { receivedBy: PERSON }, orderBy: { receivedAt: 'asc' } },
  deposits: { orderBy: { at: 'asc' } },
  hold: { select: { id: true } },
  createdBy: PERSON,
} satisfies Prisma.ContractInclude;

export type ContractWithRelations = Prisma.ContractGetPayload<{ include: typeof CONTRACT_INCLUDE }>;

/** The kinds of the photos already on the server for each contract asked. */
export async function photoKindsByContract(
  db: Prisma.TransactionClient,
  contractIds: readonly string[],
): Promise<Map<string, PhotoKind[]>> {
  const photos = await db.photo.findMany({
    where: { ownerType: 'CONTRACT', ownerId: { in: [...contractIds] } },
    select: { ownerId: true, kind: true },
  });
  const kinds = new Map<string, PhotoKind[]>();
  for (const photo of photos)
    kinds.set(photo.ownerId, [...(kinds.get(photo.ownerId) ?? []), photo.kind]);
  return kinds;
}

export function toContract(
  row: ContractWithRelations,
  photoKinds: readonly PhotoKind[],
  now: Date,
): Contract {
  const returnAt = row.returnAt.toISOString();
  const received = row.deposits.find((movement) => movement.kind === 'RECEIVED');
  return {
    id: row.id,
    paperNumber: row.paperNumber,
    status: row.status,
    location: row.location,
    customer: row.customer,
    drivers: row.drivers.map(({ driver }) => driver),
    vehicle: {
      id: row.vehicle.id,
      plate: row.vehicle.plate,
      bikeModelId: row.vehicle.bikeModelId,
      bikeModelName: row.vehicle.bikeModel.name,
      licenseClass: row.vehicle.bikeModel.licenseClass,
    },
    pickupAt: row.pickupAt.toISOString(),
    returnAt,
    delivery:
      row.deliveryAddress === null
        ? null
        : {
            address: row.deliveryAddress,
            distanceMeters: row.deliveryDistanceMeters ?? 0,
            routedDistanceMeters: row.deliveryRoutedDistanceMeters,
            estimateId: row.deliveryEstimateId,
          },
    listedRentVnd: row.listedRentVnd,
    listedDeliveryFeeVnd: row.listedDeliveryFeeVnd,
    paperRentVnd: row.paperRentVnd,
    paperDeliveryFeeVnd: row.paperDeliveryFeeVnd,
    adjustments: row.adjustments.map(({ line, kind, amountVnd, reason }) => ({
      line,
      kind,
      amountVnd,
      reason,
    })),
    deposit: { amountVnd: received?.amountVnd ?? 0, method: received?.method ?? 'CASH' },
    payments: row.payments.map((payment) => ({
      id: payment.id,
      category: payment.category,
      amountVnd: payment.amountVnd,
      method: payment.method,
      foreignCash:
        payment.foreignCurrency === null || payment.foreignAmount === null
          ? null
          : { currency: payment.foreignCurrency, amount: payment.foreignAmount.toNumber() },
      note: payment.note,
      receivedAt: payment.receivedAt.toISOString(),
      receivedBy: payment.receivedBy,
    })),
    itemsGiven: {
      helmets: row.helmets,
      raincoats: row.raincoats,
      registrationCopy: row.registrationCopy,
    },
    pickupOdometerKm: row.pickupOdometerKm,
    fuelPercent: row.fuelPercent,
    unlicensedDriver: row.unlicensedDriver,
    guarantee: row.guarantee,
    holdId: row.hold?.id ?? null,
    note: row.note,
    missingPhotoKinds: missingPhotoKinds(photoKinds),
    overdue: contractIsOverdue({ status: row.status, returnAt }, now),
    createdBy: row.createdBy,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function paperNumberTaken(): ConflictException {
  return new ConflictException({
    code: ERROR_CODES.CONFLICT_PAPER_NUMBER_TAKEN,
    message: 'Another contract has this paper number.',
    errors: [{ field: 'paperNumber', message: ERROR_CODES.CONFLICT_PAPER_NUMBER_TAKEN }],
  });
}

export function customerDocumentRequired(): UnprocessableEntityException {
  return new UnprocessableEntityException({
    code: ERROR_CODES.CUSTOMER_DOCUMENT_REQUIRED,
    message: 'A contract needs the guest passport or ID card on file.',
    errors: [{ field: 'customerId', message: ERROR_CODES.CUSTOMER_DOCUMENT_REQUIRED }],
  });
}

export function driversNotOfCustomer(): UnprocessableEntityException {
  return new UnprocessableEntityException({
    code: ERROR_CODES.VALIDATION_FAILED,
    message: 'Every rider must be one of the guest riders.',
    errors: [{ field: 'driverIds', message: 'driverNotOfCustomer' }],
  });
}

export function adjustmentReasonRequired(): UnprocessableEntityException {
  return new UnprocessableEntityException({
    code: ERROR_CODES.ADJUSTMENT_REASON_REQUIRED,
    message: 'The paper differs from the listed price; say why.',
    errors: [{ field: 'adjustmentReason', message: ERROR_CODES.ADJUSTMENT_REASON_REQUIRED }],
  });
}

export function unlicensedNotAcknowledged(): UnprocessableEntityException {
  return new UnprocessableEntityException({
    code: ERROR_CODES.UNLICENSED_NOT_ACKNOWLEDGED,
    message: 'A rider lacks the licence this model needs; the signed undertaking is required.',
    errors: [{ field: 'unlicensedAcknowledged', message: ERROR_CODES.UNLICENSED_NOT_ACKNOWLEDGED }],
  });
}

export function paymentTooHigh(): UnprocessableEntityException {
  return new UnprocessableEntityException({
    code: ERROR_CODES.VALIDATION_FAILED,
    message: 'More rent taken than the paper says.',
    errors: [{ field: 'payment.rentVnd', message: 'paymentTooHigh' }],
  });
}
