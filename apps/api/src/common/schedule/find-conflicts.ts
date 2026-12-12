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

/**
 * Why the bike may not be free over the time asked (the same half-open rule as
 * `intervalsOverlap`): rentals under way, holds still held, and maintenance. A late rental keeps
 * the bike busy until now, since it is not back yet.
 */
export async function findConflicts(
  tx: Prisma.TransactionClient,
  query: ScheduleQuery,
  now: Date,
): Promise<ScheduleConflict[]> {
  const [contracts, holds, vehicle] = await Promise.all([
    tx.contract.findMany({
      where: {
        vehicleId: query.vehicleId,
        status: 'ACTIVE',
        pickupAt: { lt: query.returnAt },
        ...(query.excludeContractId === null ? {} : { id: { not: query.excludeContractId } }),
      },
      include: { customer: { select: { fullName: true } } },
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
    ...contracts
      .filter((contract) => contractBusyUntil(contract.returnAt, now) > query.pickupAt)
      .map((contract): ScheduleConflict => ({
        kind: 'CONTRACT',
        contractId: contract.id,
        customerName: contract.customer.fullName,
        pickupAt: contract.pickupAt.toISOString(),
        returnAt: contract.returnAt.toISOString(),
      })),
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
