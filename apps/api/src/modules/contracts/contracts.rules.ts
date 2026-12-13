import { ConflictException, UnprocessableEntityException } from '@nestjs/common';
import type { CountryCode } from '@motorent/contracts/countries';
import {
  contractIsOverdue,
  licenseCovers,
  rentDueVnd,
  type Contract,
} from '@motorent/contracts/contracts';
import { ERROR_CODES } from '@motorent/contracts/errors';
import { holdDurationMinutes } from '@motorent/contracts/holds';
import { missingPhotoKinds } from '@motorent/contracts/photos';
import { photosMissing, type ContractPhotoKinds } from '../../common/schedule/photo-kinds';
import type { Prisma } from '../../generated/prisma/client';

const PERSON = { select: { id: true, displayName: true } } as const;

/** What a contract is read with: the guest, riders, bike and model, money and its hold. */
export const CONTRACT_INCLUDE = {
  location: { select: { id: true, name: true } },
  customer: {
    select: {
      id: true,
      fullName: true,
      phone: true,
      nationality: true,
      documentType: true,
      documentNumber: true,
    },
  },
  drivers: {
    include: { driver: { select: { id: true, fullName: true, licenseClass: true } } },
  },
  vehicle: {
    select: {
      id: true,
      plate: true,
      bikeModelId: true,
      bikeModel: { select: { name: true, licenseClass: true, type: true } },
    },
  },
  // Rows saved together share their time; the ids (cuid, made in order) keep the order they were saved.
  adjustments: { orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] },
  payments: { include: { receivedBy: PERSON }, orderBy: [{ receivedAt: 'asc' }, { id: 'asc' }] },
  deposits: { include: { by: PERSON }, orderBy: [{ at: 'asc' }, { id: 'asc' }] },
  extensions: { include: { createdBy: PERSON }, orderBy: { createdAt: 'asc' } },
  swaps: {
    include: {
      createdBy: PERSON,
      fromVehicle: { select: { id: true, plate: true } },
      toVehicle: { select: { id: true, plate: true } },
    },
    orderBy: { swappedAt: 'asc' },
  },
  return: { include: { createdBy: PERSON } },
  hold: { select: { id: true } },
  createdBy: PERSON,
} satisfies Prisma.ContractInclude;

export type ContractWithRelations = Prisma.ContractGetPayload<{ include: typeof CONTRACT_INCLUDE }>;

/** The deposit moves only as cash or a transfer; DEPOSIT is how a payment is taken from it. */
const depositMethod = (method: string): 'CASH' | 'TRANSFER' =>
  method === 'TRANSFER' ? 'TRANSFER' : 'CASH';

const sumOf = (rows: readonly { amountVnd: number }[]) =>
  rows.reduce((total, row) => total + row.amountVnd, 0);

/** The odometer when the bike the guest has now was handed over: at pick-up, or at the last swap. */
export function handoverOdometerKm(row: {
  pickupOdometerKm: number;
  swaps: readonly { toOdometerKm: number }[];
}): number {
  return row.swaps.at(-1)?.toOdometerKm ?? row.pickupOdometerKm;
}

/** The bike the rental started on: the first swap's old bike, or the bike it is on. */
export function firstVehicleId(row: {
  vehicleId: string;
  swaps: readonly { fromVehicleId: string }[];
}): string {
  return row.swaps[0]?.fromVehicleId ?? row.vehicleId;
}

export function toContract(
  row: ContractWithRelations,
  photoKinds: ContractPhotoKinds,
  now: Date,
): Contract {
  const returnAt = row.returnAt.toISOString();
  const received = row.deposits.filter((movement) => movement.kind === 'RECEIVED');
  const givenBackOrKept = row.deposits.filter((movement) => movement.kind !== 'RECEIVED');
  const rentPaidVnd = sumOf(row.payments.filter((payment) => payment.category === 'RENT'));
  const until = row.return?.returnedAt ?? now;
  const rentDue = rentDueVnd(
    row.paperRentVnd,
    holdDurationMinutes(row.pickupAt.toISOString(), returnAt),
    Math.floor((until.getTime() - row.pickupAt.getTime()) / 60_000),
  );
  return {
    id: row.id,
    paperNumber: row.paperNumber,
    status: row.status,
    location: row.location,
    customer: { ...row.customer, nationality: row.customer.nationality as CountryCode | null },
    drivers: row.drivers.map(({ driver }) => driver),
    vehicle: {
      id: row.vehicle.id,
      plate: row.vehicle.plate,
      bikeModelId: row.vehicle.bikeModelId,
      bikeModelName: row.vehicle.bikeModel.name,
      licenseClass: row.vehicle.bikeModel.licenseClass,
      type: row.vehicle.bikeModel.type,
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
    adjustmentReason: row.adjustmentReason,
    pricedModelId: row.pricedModelId,
    adjustments: row.adjustments.map(({ line, kind, amountVnd, reason }) => ({
      line,
      kind,
      amountVnd,
      reason,
    })),
    deposit: {
      amountVnd: sumOf(received),
      method: depositMethod(received[0]?.method ?? 'CASH'),
      heldVnd: sumOf(received) - sumOf(givenBackOrKept),
    },
    depositMovements: row.deposits.map((movement) => ({
      kind: movement.kind,
      amountVnd: movement.amountVnd,
      method: depositMethod(movement.method),
      at: movement.at.toISOString(),
      by: movement.by,
    })),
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
    rentPaidVnd,
    // A return settles the rent (what was owing came out of the deposit): nothing is owed after.
    rentOwingVnd: row.return === null ? Math.max(0, rentDue - rentPaidVnd) : 0,
    handoverOdometerKm: handoverOdometerKm(row),
    extensions: row.extensions.map((extension) => ({
      id: extension.id,
      previousReturnAt: extension.previousReturnAt.toISOString(),
      newReturnAt: extension.newReturnAt.toISOString(),
      listedExtraVnd: extension.listedExtraVnd,
      paperExtraVnd: extension.paperExtraVnd,
      note: extension.note,
      createdBy: extension.createdBy,
      createdAt: extension.createdAt.toISOString(),
    })),
    swaps: row.swaps.map((swap) => {
      const kinds = photoKinds.swaps.get(swap.id) ?? { old: [], new: [] };
      return {
        id: swap.id,
        fromVehicle: swap.fromVehicle,
        toVehicle: swap.toVehicle,
        swappedAt: swap.swappedAt.toISOString(),
        fromOdometerKm: swap.fromOdometerKm,
        fromFuelPercent: swap.fromFuelPercent,
        toOdometerKm: swap.toOdometerKm,
        toFuelPercent: swap.toFuelPercent,
        reason: swap.reason,
        createdBy: swap.createdBy,
        createdAt: swap.createdAt.toISOString(),
        missingOldPhotoKinds: missingPhotoKinds('SWAP_OLD', kinds.old),
        missingNewPhotoKinds: missingPhotoKinds('SWAP_NEW', kinds.new),
      };
    }),
    return: row.return === null ? null : toContractReturn(row.return, photoKinds.return),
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
    missingPhotoKinds: missingPhotoKinds('CONTRACT', photoKinds.handover),
    overdue: contractIsOverdue({ status: row.status, returnAt }, now),
    photosComplete: !photosMissing(row, photoKinds),
    createdBy: row.createdBy,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function toContractReturn(
  row: NonNullable<ContractWithRelations['return']>,
  photoKinds: ContractPhotoKinds['return'],
): NonNullable<Contract['return']> {
  return {
    returnedAt: row.returnedAt.toISOString(),
    odometerKm: row.odometerKm,
    fuelPercent: row.fuelPercent,
    itemsBack: {
      helmets: row.helmetsBack,
      raincoats: row.raincoatsBack,
      registrationCopy: row.registrationCopyBack,
    },
    condition: row.condition,
    pickup:
      row.pickupAddress === null
        ? null
        : {
            address: row.pickupAddress,
            distanceMeters: row.pickupDistanceMeters ?? 0,
            routedDistanceMeters: row.pickupRoutedDistanceMeters,
            estimateId: row.pickupEstimateId,
          },
    listedLateFeeVnd: row.listedLateFeeVnd,
    paperLateFeeVnd: row.paperLateFeeVnd,
    listedPickupFeeVnd: row.listedPickupFeeVnd,
    paperPickupFeeVnd: row.paperPickupFeeVnd,
    depositRefundVnd: row.depositRefundVnd,
    depositRefundMethod: depositMethod(row.depositRefundMethod),
    createdBy: row.createdBy,
    createdAt: row.createdAt.toISOString(),
    missingPhotoKinds: missingPhotoKinds('RETURN', photoKinds),
  };
}

/** 409: someone changed the contract since the correction form read it; read it again. */
export function contractChanged(): ConflictException {
  return new ConflictException({
    code: ERROR_CODES.CONTRACT_CHANGED,
    message: 'The contract changed since it was read.',
  });
}

/** 409: the bike is back; the contract takes no more addenda, returns or corrections. */
export function contractNotActive(): ConflictException {
  return new ConflictException({
    code: ERROR_CODES.CONTRACT_NOT_ACTIVE,
    message: 'The contract is returned.',
  });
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

/** 422 at one field, with the code as its message: the form shows it there. */
function refusedAt(code: string, field: string, message: string): UnprocessableEntityException {
  return new UnprocessableEntityException({ code, message, errors: [{ field, message: code }] });
}

export const extensionNotLater = () =>
  refusedAt(ERROR_CODES.EXTENSION_NOT_LATER, 'newReturnAt', 'The new return is not later.');

export const swapSameVehicle = () =>
  refusedAt(ERROR_CODES.SWAP_SAME_VEHICLE, 'toVehicleId', 'The guest already has this bike.');

export const swapVehicleInactive = () =>
  refusedAt(ERROR_CODES.REFERENCE_INACTIVE, 'toVehicleId', 'The vehicle is no longer in use.');

export const timeOutOfRange = (field: string) =>
  refusedAt(
    ERROR_CODES.TIME_OUT_OF_RANGE,
    field,
    'The time is before the bike was handed over, or after now.',
  );

export const odometerBelowHandover = (field: string) =>
  refusedAt(
    ERROR_CODES.ODOMETER_BELOW_HANDOVER,
    field,
    'The odometer reads less than when the bike was handed over.',
  );

/** The riders named must be the guest's; those without the licence the model needs are listed. */
export async function ridersLacking(
  tx: Prisma.TransactionClient,
  customerId: string,
  driverIds: readonly string[],
  required: Parameters<typeof licenseCovers>[1],
): Promise<string[]> {
  const drivers = await tx.driver.findMany({
    where: { id: { in: [...driverIds] }, customerId },
    select: { id: true, licenseClass: true },
  });
  if (drivers.length !== driverIds.length) throw driversNotOfCustomer();
  return drivers
    .filter((driver) => !licenseCovers(driver.licenseClass, required))
    .map((driver) => driver.id);
}

export const feeItemInactive = () =>
  refusedAt(ERROR_CODES.FEE_ITEM_INACTIVE, 'feeItems', 'A fee table item is no longer in use.');

/** More rent given back than the guest has paid. */
export const refundTooHigh = () =>
  new UnprocessableEntityException({
    code: ERROR_CODES.VALIDATION_FAILED,
    message: 'More rent given back than was paid.',
    errors: [{ field: 'rentRefund.amountVnd', message: 'refundTooHigh' }],
  });
