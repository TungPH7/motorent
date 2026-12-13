import { splitForeignCash } from '@motorent/contracts/cash';
import { Injectable } from '@nestjs/common';
import {
  CLOCK_SKEW_MINUTES,
  lineAdjustment,
  rentDueVnd,
  settleReturn,
  type Contract,
  type ReturnCharge,
  type ReturnContractRequest,
} from '@motorent/contracts/contracts';
import { deliveryFee } from '@motorent/contracts/delivery-fee';
import { holdDurationMinutes } from '@motorent/contracts/holds';
import {
  lateFee,
  MAX_RENTAL_DAYS,
  MINUTES_PER_DAY,
  rentalPrice,
  type RatePlan,
} from '@motorent/contracts/pricing';
import { Clock } from '../../common/clock/clock';
import { isUniqueViolation, notFound } from '../../common/errors/http-errors';
import { citedDistance } from '../../common/schedule/cited-distance';
import { PrismaService } from '../../database/prisma.service';
import { lockContract, lockVehicle } from '../../database/reference-locks';
import type { Prisma } from '../../generated/prisma/client';
import { AuditService } from '../audit/audit.service';
import { SettingsService } from '../settings/settings.service';
import { ContractsService, type SavedContract } from './contracts.service';
import {
  adjustmentReasonRequired,
  contractNotActive,
  feeItemInactive,
  odometerBelowHandover,
  refundTooHigh,
  timeOutOfRange,
} from './contracts.rules';

const MS_PER_MINUTE = 60_000;

/** A charge of the return; a fee table line keeps the item it charges. */
interface Charge extends ReturnCharge {
  feeItemId: string | null;
}

/** The listed fees of a return: late by the model the rental keeps, pick-up by the delivery rule. */
interface ListedFees {
  lateFeeVnd: number;
  pickupFeeVnd: number;
}

/**
 * The return record (§6.3.1, §6.3.2; docs/hop-dong/mau-hop-dong.md part 3). Every charge comes out
 * of the deposit first, in the paper's order; what it does not cover the guest pays; the rest of
 * the deposit, and any rent given back, goes back to the guest. The rental then ends.
 */
@Injectable()
export class ReturnsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly contracts: ContractsService,
    private readonly settings: SettingsService,
    private readonly clock: Clock,
  ) {}

  async return(
    actorId: string,
    contractId: string,
    input: ReturnContractRequest,
  ): Promise<SavedContract> {
    const saved = await this.findByRequestId(input.requestId);
    if (saved) return saved;
    const settings = await this.settings.get();
    try {
      return await this.prisma.$transaction(async (tx): Promise<SavedContract> => {
        const locked = await lockContract(tx, contractId);
        if (!locked) throw notFound('No such contract.');
        // A copy of this request that was saving when this one arrived has committed by now.
        const resent = await this.findByRequestId(input.requestId, tx);
        if (resent) return resent;
        const current = await this.contracts.read(tx, contractId);
        if (current.status !== 'ACTIVE') throw contractNotActive();
        const vehicle = await lockVehicle(tx, current.vehicle.id);
        if (!vehicle) throw notFound('No such vehicle.');

        const now = this.clock.now();
        const returnedAt = new Date(input.returnedAt);
        const handedOverAt = Date.parse(current.swaps.at(-1)?.swappedAt ?? current.pickupAt);
        const latest = now.getTime() + CLOCK_SKEW_MINUTES * MS_PER_MINUTE;
        if (returnedAt.getTime() < handedOverAt || returnedAt.getTime() > latest) {
          throw timeOutOfRange('returnedAt');
        }
        if (input.odometerKm < current.handoverOdometerKm)
          throw odometerBelowHandover('odometerKm');
        const feeLines = await this.feeLines(tx, input.feeItems);

        const model = await tx.bikeModel.findUniqueOrThrow({
          where: { id: current.pricedModelId },
        });
        const routedDistanceMeters = await citedDistance(tx, input.pickup, vehicle.locationId);
        const listed: ListedFees = {
          lateFeeVnd: listedLateFee(model, current, returnedAt),
          pickupFeeVnd:
            input.pickup === null ? 0 : deliveryFee(settings.delivery, input.pickup.distanceMeters),
        };
        const adjustments = [
          ...lineAdjustment('LATE_FEE', listed.lateFeeVnd, input.paperLateFeeVnd),
          ...lineAdjustment('PICKUP', listed.pickupFeeVnd, input.paperPickupFeeVnd),
        ];
        if (adjustments.length > 0 && input.adjustmentReason === '') {
          throw adjustmentReasonRequired();
        }
        const rentRefundVnd = input.rentRefund?.amountVnd ?? 0;
        if (rentRefundVnd > current.rentPaidVnd) throw refundTooHigh();

        const settlement = settleReturn({
          charges: [
            ...charge('RENT', rentOwingAt(current, returnedAt), ''),
            ...charge('LATE_FEE', input.paperLateFeeVnd, ''),
            ...charge('PICKUP', input.paperPickupFeeVnd, input.pickup?.address ?? ''),
            ...feeLines,
            ...input.damages.flatMap((damage) =>
              charge('DAMAGE', damage.amountVnd, damage.description),
            ),
          ],
          rentRefundVnd,
          depositHeldVnd: current.deposit.heldVnd,
        });

        const record = await tx.contractReturn.create({
          data: {
            requestId: input.requestId,
            contractId,
            returnedAt,
            odometerKm: input.odometerKm,
            fuelPercent: input.fuelPercent,
            helmetsBack: input.itemsBack.helmets,
            raincoatsBack: input.itemsBack.raincoats,
            registrationCopyBack: input.itemsBack.registrationCopy,
            condition: input.condition,
            pickupAddress: input.pickup?.address ?? null,
            pickupDistanceMeters: input.pickup?.distanceMeters ?? null,
            pickupRoutedDistanceMeters: input.pickup === null ? null : routedDistanceMeters,
            pickupEstimateId: input.pickup?.estimateId ?? null,
            listedLateFeeVnd: listed.lateFeeVnd,
            paperLateFeeVnd: input.paperLateFeeVnd,
            listedPickupFeeVnd: listed.pickupFeeVnd,
            paperPickupFeeVnd: input.paperPickupFeeVnd,
            depositRefundVnd: settlement.depositRefundVnd,
            depositRefundMethod: input.depositRefundMethod,
            createdById: actorId,
          },
        });
        await tx.priceAdjustment.createMany({
          data: adjustments.map((adjustment) => ({
            ...adjustment,
            contractId,
            reason: input.adjustmentReason,
            createdById: actorId,
          })),
        });
        const foreign = input.payment.foreignCash;
        const payments = [
          ...settlement.deducted.map((line) => ({ line, method: 'DEPOSIT' as const })),
          ...settlement.paid.map((line) => ({ line, method: input.payment.method })),
        ];
        const firstPaid = settlement.deducted.length;
        // Foreign cash pays what the deposit did not cover: each paid line carries its share.
        const foreignParts =
          foreign === null
            ? []
            : splitForeignCash(
                foreign.amount,
                settlement.paid.map((line) => line.amountVnd),
              );
        const foreignOf = (index: number) => {
          const part = foreignParts[index - firstPaid] ?? 0;
          return foreign === null || part === 0
            ? { foreignCurrency: null, foreignAmount: null }
            : { foreignCurrency: foreign.currency, foreignAmount: part };
        };
        await tx.payment.createMany({
          data: [
            ...payments.map(({ line, method }, index) => ({
              contractId,
              category: line.category,
              amountVnd: line.amountVnd,
              method,
              ...foreignOf(index),
              note: line.note,
              feeItemId: line.feeItemId,
              receivedById: actorId,
              receivedAt: now,
            })),
            ...(input.rentRefund === null
              ? []
              : [
                  {
                    contractId,
                    category: 'RENT' as const,
                    amountVnd: -input.rentRefund.amountVnd,
                    method: input.depositRefundMethod,
                    note: input.rentRefund.reason,
                    receivedById: actorId,
                    receivedAt: now,
                  },
                ]),
          ],
        });
        await tx.depositMovement.createMany({
          data: [
            ...(settlement.deductedVnd > 0
              ? [
                  {
                    contractId,
                    kind: 'DEDUCTED' as const,
                    amountVnd: settlement.deductedVnd,
                    method: current.deposit.method,
                    byId: actorId,
                    at: now,
                  },
                ]
              : []),
            ...(settlement.depositRefundVnd > 0
              ? [
                  {
                    contractId,
                    kind: 'REFUNDED' as const,
                    amountVnd: settlement.depositRefundVnd,
                    method: input.depositRefundMethod,
                    byId: actorId,
                    at: now,
                  },
                ]
              : []),
          ],
        });
        await tx.contract.update({ where: { id: contractId }, data: { status: 'RETURNED' } });
        await tx.vehicle.update({
          where: { id: current.vehicle.id },
          data: { odometerKm: input.odometerKm },
        });
        await this.audit.record(tx, {
          actorId,
          action: 'CONTRACT_RETURNED',
          entityType: 'ContractReturn',
          entityId: record.id,
          before: { contractId, status: current.status, depositHeldVnd: current.deposit.heldVnd },
          after: { contractId, ...input, listed, settlement },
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

  /** One charge per fee table line, its price times the quantity; every item must still be in use. */
  private async feeLines(
    tx: Prisma.TransactionClient,
    lines: ReturnContractRequest['feeItems'],
  ): Promise<Charge[]> {
    if (lines.length === 0) return [];
    const items = await tx.feeItem.findMany({
      where: { id: { in: lines.map((line) => line.feeItemId) } },
    });
    const byId = new Map(items.map((item) => [item.id, item]));
    return lines.map((line) => {
      const item = byId.get(line.feeItemId);
      if (!item?.isActive) throw feeItemInactive();
      return {
        category: 'DAMAGE',
        amountVnd: item.amountVnd * line.quantity,
        note: `${item.name} × ${line.quantity.toString()}`,
        feeItemId: item.id,
      };
    });
  }

  private async findByRequestId(
    requestId: string,
    db: Prisma.TransactionClient = this.prisma,
  ): Promise<SavedContract | null> {
    const row = await db.contractReturn.findUnique({
      where: { requestId },
      select: { contractId: true },
    });
    return row ? { contract: await this.contracts.read(db, row.contractId), created: false } : null;
  }
}

/** A charge above 0, or none. */
function charge(category: ReturnCharge['category'], amountVnd: number, note: string): Charge[] {
  return amountVnd > 0 ? [{ category, amountVnd, note, feeItemId: null }] : [];
}

/** Rent of the 30-day periods started by the return, less what was paid (§6.3.2). */
function rentOwingAt(contract: Contract, returnedAt: Date): number {
  const elapsedMinutes = Math.floor(
    (returnedAt.getTime() - Date.parse(contract.pickupAt)) / MS_PER_MINUTE,
  );
  const due = rentDueVnd(
    contract.paperRentVnd,
    holdDurationMinutes(contract.pickupAt, contract.returnAt),
    elapsedMinutes,
  );
  return Math.max(0, due - contract.rentPaidVnd);
}

/** The late fee by the model the rental keeps, at the tier of its length (§6.3.2). */
function listedLateFee(plan: RatePlan, contract: Contract, returnedAt: Date): number {
  const rentalDays = rentalPrice(
    plan,
    holdDurationMinutes(contract.pickupAt, contract.returnAt),
  ).days;
  const lateMinutes = Math.floor(
    (returnedAt.getTime() - Date.parse(contract.returnAt)) / MS_PER_MINUTE,
  );
  return lateFee(
    plan,
    Math.min(rentalDays, MAX_RENTAL_DAYS),
    Math.min(Math.max(0, lateMinutes), MAX_RENTAL_DAYS * MINUTES_PER_DAY),
  );
}
