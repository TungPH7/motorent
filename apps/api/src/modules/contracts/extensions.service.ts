import { Injectable } from '@nestjs/common';
import {
  extensionQuote,
  priceAdjustments,
  type ExtendContractRequest,
} from '@motorent/contracts/contracts';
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
  adjustmentReasonRequired,
  contractNotActive,
  extensionNotLater,
  paymentTooHigh,
} from './contracts.rules';

/**
 * Extensions (§6.3.1): an addendum moving the return later. The extra is priced from the model the
 * rental keeps, as the whole rental to its new return less what was listed before; the paper extra
 * may differ with a reason, kept on the addendum's own adjustment line.
 */
@Injectable()
export class ExtensionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly contracts: ContractsService,
    private readonly clock: Clock,
  ) {}

  async extend(
    actorId: string,
    contractId: string,
    input: ExtendContractRequest,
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
        await lockVehicle(tx, current.vehicle.id);
        const previousReturnAt = new Date(current.returnAt);
        const newReturnAt = new Date(input.newReturnAt);
        if (newReturnAt.getTime() <= previousReturnAt.getTime()) throw extensionNotLater();

        const now = this.clock.now();
        const conflicts = await findConflicts(
          tx,
          {
            vehicleId: current.vehicle.id,
            pickupAt: previousReturnAt,
            returnAt: newReturnAt,
            excludeHoldId: null,
            excludeContractId: contractId,
          },
          now,
        );
        if (conflicts.length > 0 && !input.acknowledgeConflicts) throw scheduleConflict();

        const model = await tx.bikeModel.findUniqueOrThrow({
          where: { id: current.pricedModelId },
        });
        const quote = extensionQuote(model, {
          pickupAt: current.pickupAt,
          newReturnAt: input.newReturnAt,
          listedRentVnd: current.listedRentVnd,
        });
        const adjustments = priceAdjustments(
          { rentVnd: quote.listedExtraVnd, deliveryFeeVnd: 0 },
          { rentVnd: input.paperExtraVnd, deliveryFeeVnd: 0 },
        );
        if (adjustments.length > 0 && input.adjustmentReason === '') {
          throw adjustmentReasonRequired();
        }
        const paperRentVnd = current.paperRentVnd + input.paperExtraVnd;
        if (input.payment.rentVnd > paperRentVnd - current.rentPaidVnd) throw paymentTooHigh();

        const extension = await tx.contractExtension.create({
          data: {
            requestId: input.requestId,
            contractId,
            previousReturnAt,
            newReturnAt,
            listedExtraVnd: quote.listedExtraVnd,
            paperExtraVnd: input.paperExtraVnd,
            note: input.note,
            createdById: actorId,
            adjustments: {
              create: adjustments.map((adjustment) => ({
                ...adjustment,
                contractId,
                reason: input.adjustmentReason,
                createdById: actorId,
              })),
            },
          },
        });
        await tx.contract.update({
          where: { id: contractId },
          data: { returnAt: newReturnAt, listedRentVnd: quote.listedRentVnd, paperRentVnd },
        });
        if (input.payment.rentVnd > 0) {
          const foreign = input.payment.foreignCash;
          await tx.payment.create({
            data: {
              contractId,
              category: 'RENT',
              amountVnd: input.payment.rentVnd,
              method: input.payment.method,
              foreignCurrency: foreign?.currency ?? null,
              foreignAmount: foreign?.amount ?? null,
              receivedById: actorId,
              receivedAt: now,
            },
          });
        }
        await this.audit.record(tx, {
          actorId,
          action: 'CONTRACT_EXTENDED',
          entityType: 'ContractExtension',
          entityId: extension.id,
          before: { contractId, returnAt: current.returnAt, paperRentVnd: current.paperRentVnd },
          after: { contractId, ...input, listedExtraVnd: quote.listedExtraVnd },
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
    const row = await db.contractExtension.findUnique({
      where: { requestId },
      select: { contractId: true },
    });
    return row ? { contract: await this.contracts.read(db, row.contractId), created: false } : null;
  }
}
