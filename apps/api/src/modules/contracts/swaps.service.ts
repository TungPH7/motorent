import { Injectable } from '@nestjs/common';
import { CLOCK_SKEW_MINUTES, type SwapVehicleRequest } from '@motorent/contracts/contracts';
import { Clock } from '../../common/clock/clock';
import { isUniqueViolation, notFound } from '../../common/errors/http-errors';
import { findConflicts } from '../../common/schedule/find-conflicts';
import { scheduleConflict } from '../../common/schedule/schedule-errors';
import { PrismaService } from '../../database/prisma.service';
import type { Prisma } from '../../generated/prisma/client';
import { lockContract, lockVehicle } from '../../database/reference-locks';
import { AuditService } from '../audit/audit.service';
import { ContractsService, type SavedContract } from './contracts.service';
import {
  contractNotActive,
  odometerBelowHandover,
  ridersLacking,
  swapSameVehicle,
  swapVehicleInactive,
  timeOutOfRange,
  unlicensedNotAcknowledged,
} from './contracts.rules';

const MS_PER_MINUTE = 60_000;

/**
 * Bike swaps (§6.3.1): an addendum handing over another bike for the rest of the rental. The old
 * bike is free from the swap; the money stays as it was, priced by the first bike's model.
 */
@Injectable()
export class SwapsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly contracts: ContractsService,
    private readonly clock: Clock,
  ) {}

  async swap(
    actorId: string,
    contractId: string,
    input: SwapVehicleRequest,
  ): Promise<SavedContract> {
    const saved = await this.findByRequestId(input.requestId);
    if (saved) return saved;
    try {
      return await this.prisma.$transaction(async (tx): Promise<SavedContract> => {
        const locked = await lockContract(tx, contractId);
        if (!locked) throw notFound('No such contract.');
        // A copy of this request that was saving when this one arrived has committed by now.
        const resent = await this.findByRequestId(input.requestId, tx);
        if (resent) return resent;
        const current = await this.contracts.read(tx, contractId);
        if (current.status !== 'ACTIVE') throw contractNotActive();
        const fromVehicleId = current.vehicle.id;
        if (input.toVehicleId === fromVehicleId) throw swapSameVehicle();
        // Both bikes in one order, so two swaps between the same bikes never deadlock.
        const [first, second] = [fromVehicleId, input.toVehicleId].sort();
        const firstLocked = await lockVehicle(tx, first ?? '');
        const secondLocked = await lockVehicle(tx, second ?? '');
        const target = input.toVehicleId === first ? firstLocked : secondLocked;
        if (!target) throw notFound('No such vehicle.');
        if (!target.isActive) throw swapVehicleInactive();

        const now = this.clock.now();
        const swappedAt = new Date(input.swappedAt);
        const earliest = Math.max(
          Date.parse(current.pickupAt),
          ...current.swaps.map((swap) => Date.parse(swap.swappedAt)),
        );
        const latest = now.getTime() + CLOCK_SKEW_MINUTES * MS_PER_MINUTE;
        if (swappedAt.getTime() < earliest || swappedAt.getTime() > latest) {
          throw timeOutOfRange('swappedAt');
        }
        if (input.fromOdometerKm < current.handoverOdometerKm) {
          throw odometerBelowHandover('fromOdometerKm');
        }

        const model = await tx.bikeModel.findFirstOrThrow({
          where: { vehicles: { some: { id: input.toVehicleId } } },
        });
        const lacking = await ridersLacking(
          tx,
          current.customer.id,
          current.drivers.map((driver) => driver.id),
          model.licenseClass,
        );
        if (lacking.length > 0 && !input.unlicensedAcknowledged) throw unlicensedNotAcknowledged();

        const busyUntil = new Date(Math.max(Date.parse(current.returnAt), now.getTime()));
        const conflicts = await findConflicts(
          tx,
          {
            vehicleId: input.toVehicleId,
            pickupAt: swappedAt,
            returnAt: busyUntil,
            excludeHoldId: null,
            excludeContractId: contractId,
          },
          now,
        );
        if (conflicts.length > 0 && !input.acknowledgeConflicts) throw scheduleConflict();

        const swap = await tx.vehicleSwap.create({
          data: {
            requestId: input.requestId,
            contractId,
            fromVehicleId,
            toVehicleId: input.toVehicleId,
            swappedAt,
            fromOdometerKm: input.fromOdometerKm,
            fromFuelPercent: input.fromFuelPercent,
            toOdometerKm: input.toOdometerKm,
            // What A2 held for the new bike: a different km is reported (§6.3.4).
            toPriorOdometerKm: target.odometerKm,
            toFuelPercent: input.toFuelPercent,
            reason: input.reason,
            createdById: actorId,
          },
        });
        await tx.contract.update({
          where: { id: contractId },
          data: {
            vehicleId: input.toVehicleId,
            unlicensedDriver: current.unlicensedDriver || lacking.length > 0,
          },
        });
        await tx.vehicle.update({
          where: { id: fromVehicleId },
          data: {
            odometerKm: input.fromOdometerKm,
            ...(input.sendOldToMaintenance ? { technicalStatus: 'IN_MAINTENANCE' as const } : {}),
          },
        });
        await tx.vehicle.update({
          where: { id: input.toVehicleId },
          data: { odometerKm: input.toOdometerKm },
        });
        await this.audit.record(tx, {
          actorId,
          action: 'VEHICLE_SWAPPED',
          entityType: 'VehicleSwap',
          entityId: swap.id,
          before: { contractId, vehicleId: fromVehicleId },
          after: { contractId, ...input },
        });
        return { contract: await this.contracts.read(tx, contractId), created: true };
      });
    } catch (error) {
      if (!isUniqueViolation(error)) throw error;
      // The same request arrived twice at once: the other one saved it.
      const raced = await this.findByRequestId(input.requestId);
      if (raced) return raced;
      throw error;
    }
  }

  private async findByRequestId(
    requestId: string,
    db: Prisma.TransactionClient = this.prisma,
  ): Promise<SavedContract | null> {
    const row = await db.vehicleSwap.findUnique({
      where: { requestId },
      select: { contractId: true },
    });
    return row ? { contract: await this.contracts.read(db, row.contractId), created: false } : null;
  }
}
