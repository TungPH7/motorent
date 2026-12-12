import { contractSegments, type RentalSegment } from '@motorent/contracts/contracts';
import type { ScheduleConflict } from '@motorent/contracts/holds';
import type { Prisma } from '../../generated/prisma/client';

export interface ScheduleQuery {
  vehicleId: string;
  pickupAt: Date;
  returnAt: Date;
  /** The hold being edited or turned into a contract, which never clashes with itself. */
  excludeHoldId: string | null;
  /** The contract being edited, which never clashes with itself. */
  excludeContractId: string | null;
}

/** A rental keeps the bike until its expected return, or until now while it is late. */
export function contractBusyUntil(returnAt: Date, now: Date): Date {
  return returnAt.getTime() > now.getTime() ? returnAt : now;
}

/** A rental as the schedule reads it from the database. */
export interface ScheduledRental {
  pickupAt: Date;
  returnAt: Date;
  vehicleId: string;
  swaps: readonly { swappedAt: Date; fromVehicleId: string; toVehicleId: string }[];
}

/** The parts of a rental under way spent on one bike: a swap frees the old bike from its time. */
export function segmentsOnVehicle(
  rental: ScheduledRental,
  vehicleId: string,
  now: Date,
): RentalSegment[] {
  return rentalSegments(rental, now).filter((segment) => segment.vehicleId === vehicleId);
}

/** Every bike's part of a rental under way, in order. */
export function rentalSegments(rental: ScheduledRental, now: Date): RentalSegment[] {
  return contractSegments(
    {
      pickupAt: rental.pickupAt.toISOString(),
      returnAt: rental.returnAt.toISOString(),
      returnedAt: null,
      vehicleId: rental.vehicleId,
      swaps: rental.swaps.map((swap) => ({
        swappedAt: swap.swappedAt.toISOString(),
        fromVehicleId: swap.fromVehicleId,
        toVehicleId: swap.toVehicleId,
      })),
    },
    now,
  );
}

/**
 * The end a segment shows: a swap for an earlier one; the expected return for the last, which runs
 * on while the rental is late (the busy time is the segment's own `until`).
 */
export function shownUntil(segment: RentalSegment, isLast: boolean, returnAt: Date): string {
  if (!isLast || returnAt.getTime() <= Date.parse(segment.from)) return segment.until;
  return returnAt.toISOString();
}

const SWAP_POINT = { select: { swappedAt: true, fromVehicleId: true, toVehicleId: true } } as const;

/**
 * Why the bike may not be free over the time asked (the same half-open rule as
 * `intervalsOverlap`): rentals under way, holds still held, and maintenance. A late rental keeps
 * the bike busy until now, since it is not back yet; a swapped one keeps each bike for its part.
 */
export async function findConflicts(
  tx: Prisma.TransactionClient,
  query: ScheduleQuery,
  now: Date,
): Promise<ScheduleConflict[]> {
  const [contracts, holds, vehicle] = await Promise.all([
    tx.contract.findMany({
      where: {
        status: 'ACTIVE',
        pickupAt: { lt: query.returnAt },
        OR: [
          { vehicleId: query.vehicleId },
          {
            swaps: {
              some: {
                OR: [{ fromVehicleId: query.vehicleId }, { toVehicleId: query.vehicleId }],
              },
            },
          },
        ],
        ...(query.excludeContractId === null ? {} : { id: { not: query.excludeContractId } }),
      },
      include: {
        customer: { select: { fullName: true } },
        swaps: { ...SWAP_POINT, orderBy: { swappedAt: 'asc' } },
      },
      orderBy: { pickupAt: 'asc' },
    }),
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
    ...contracts.flatMap((contract) => {
      const segments = rentalSegments(contract, now);
      return segments
        .map((segment, index) => ({ segment, isLast: index === segments.length - 1 }))
        .filter(
          ({ segment }) =>
            segment.vehicleId === query.vehicleId &&
            Date.parse(segment.from) < query.returnAt.getTime() &&
            Date.parse(segment.until) > query.pickupAt.getTime(),
        )
        .map(({ segment, isLast }): ScheduleConflict => ({
          kind: 'CONTRACT',
          contractId: contract.id,
          customerName: contract.customer.fullName,
          pickupAt: segment.from,
          returnAt: shownUntil(segment, isLast, contract.returnAt),
        }));
    }),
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
