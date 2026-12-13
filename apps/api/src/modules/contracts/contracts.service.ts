import { Injectable } from '@nestjs/common';
import {
  CONTRACT_LIST_LIMIT,
  licenseCovers,
  paperNumberKey,
  priceAdjustments,
  type Contract,
  type ContractListQuery,
  type ContractListResponse,
  type CreateContractRequest,
  type PriceAdjustment,
  type RecordPaymentRequest,
  type UpdateContractRequest,
} from '@motorent/contracts/contracts';
import { splitForeignCash } from '@motorent/contracts/cash';
import { deliveryFee } from '@motorent/contracts/delivery-fee';
import { holdDurationMinutes } from '@motorent/contracts/holds';
import { addCalendarDays, shopDayStart } from '@motorent/contracts/shop-time';
import { rentalPrice } from '@motorent/contracts/pricing';
import { Clock } from '../../common/clock/clock';
import { isUniqueViolation, notFound } from '../../common/errors/http-errors';
import { findConflicts } from '../../common/schedule/find-conflicts';
import { PrismaService } from '../../database/prisma.service';
import { lockContract, lockHold, lockVehicle } from '../../database/reference-locks';
import type { Prisma } from '../../generated/prisma/client';
import { AuditService } from '../audit/audit.service';
import { citedDistance } from '../../common/schedule/cited-distance';
import { contractPhotoKinds, NO_PHOTOS } from '../../common/schedule/photo-kinds';
import { takeLimited } from '../../common/lib/take-limited';
import { customerSearchWhere } from '../customers/customers.rules';
import { assertPaperNumberUsable } from '../../common/schedule/paper-books';
import {
  holdClosed,
  scheduleConflict,
  vehicleInactive,
} from '../../common/schedule/schedule-errors';
import { SettingsService } from '../settings/settings.service';
import {
  adjustmentReasonRequired,
  CONTRACT_INCLUDE,
  contractChanged,
  contractNotActive,
  firstVehicleId,
  customerDocumentRequired,
  paperNumberTaken,
  paymentTooHigh,
  ridersLacking,
  toContract,
  unlicensedNotAcknowledged,
} from './contracts.rules';

/** The filters of the contract list, each one a condition all rows meet. */
function contractListWhere(query: ContractListQuery, now: Date): Prisma.ContractWhereInput[] {
  const where: Prisma.ContractWhereInput[] = [];
  if (query.status !== 'ALL') where.push({ status: query.status });
  if (query.customerId !== undefined) where.push({ customerId: query.customerId });
  if (query.createdById !== undefined) where.push({ createdById: query.createdById });
  if (query.vehicleId !== undefined) {
    const vehicleId = query.vehicleId;
    where.push({
      OR: [
        { vehicleId },
        { swaps: { some: { OR: [{ fromVehicleId: vehicleId }, { toVehicleId: vehicleId }] } } },
      ],
    });
  }
  if (query.from !== undefined) {
    // The rental ends at its real return, or is still out: up to its return time or now.
    const start = shopDayStart(query.from);
    where.push({
      OR: [
        { status: 'RETURNED', return: { is: { returnedAt: { gte: start } } } },
        start <= now ? { status: 'ACTIVE' } : { status: 'ACTIVE', returnAt: { gte: start } },
      ],
    });
  }
  if (query.to !== undefined) {
    where.push({ pickupAt: { lt: shopDayStart(addCalendarDays(query.to, 1)) } });
  }
  if (query.q !== '') {
    const key = paperNumberKey(query.q);
    where.push({
      OR: [
        { customer: customerSearchWhere(query.q) },
        ...(key === '' ? [] : [{ paperNumberKey: { contains: key } }]),
      ],
    });
  }
  return where;
}

/** A contract's riders, checked against the guest: the ones short of the model's licence. */

interface CheckedRiders {
  lackingIds: string[];
}

/** A contract, and whether this request made it (false: the same request came again). */
export interface SavedContract {
  contract: Contract;
  created: boolean;
}

@Injectable()
export class ContractsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly settings: SettingsService,
    private readonly clock: Clock,
  ) {}

  /**
   * Contracts for the list and the lookup (§6.10: who rented which bike to whom): under way the
   * next return first, returned the latest return first, all of them the latest pick-up first.
   * At most ${CONTRACT_LIST_LIMIT}; `truncated` says more matched.
   */
  async list(query: ContractListQuery): Promise<ContractListResponse> {
    const now = this.clock.now();
    const rows = await this.prisma.contract.findMany({
      where: { AND: contractListWhere(query, now) },
      include: CONTRACT_INCLUDE,
      orderBy:
        query.status === 'ACTIVE'
          ? [{ returnAt: 'asc' }, { id: 'asc' }]
          : query.status === 'RETURNED'
            ? [{ return: { returnedAt: 'desc' } }, { id: 'asc' }]
            : [{ pickupAt: 'desc' }, { id: 'asc' }],
      take: CONTRACT_LIST_LIMIT + 1,
    });
    const { data, truncated } = takeLimited(rows, CONTRACT_LIST_LIMIT);
    const kinds = await contractPhotoKinds(this.prisma, data);
    return {
      data: data.map((row) => toContract(row, kinds.get(row.id) ?? NO_PHOTOS, now)),
      truncated,
    };
  }

  get(id: string): Promise<Contract> {
    return this.read(this.prisma, id);
  }

  /**
   * Enters a paper contract at handover, in one transaction: the bike row is locked first, so a
   * second rental or hold of it waits and then sees this one. Prices are worked out here, never
   * taken from the client; the paper amounts and their differences are recorded beside them.
   */
  async create(actorId: string, input: CreateContractRequest): Promise<SavedContract> {
    const saved = await this.findByRequestId(input.requestId);
    if (saved) return { contract: saved, created: false };
    const settings = await this.settings.get();
    try {
      return await this.prisma.$transaction(async (tx): Promise<SavedContract> => {
        const vehicle = await lockVehicle(tx, input.vehicleId);
        if (!vehicle) throw notFound('No such vehicle.');
        // A copy of this request that was saving when this one arrived has committed by now.
        const resent = await this.findByRequestId(input.requestId, tx);
        if (resent) return { contract: resent, created: false };
        if (!vehicle.isActive) throw vehicleInactive();
        await assertPaperNumberUsable(tx, paperNumberKey(input.paperNumber));
        if (input.holdId !== null) {
          const hold = await lockHold(tx, input.holdId);
          if (!hold) throw notFound('No such hold.');
          if (hold.status !== 'HELD') throw holdClosed();
        }
        const customer = await tx.customer.findUnique({
          where: { id: input.customerId },
          select: { documentType: true, documentNumber: true },
        });
        if (!customer) throw notFound('No such customer.');
        if (customer.documentType === null || customer.documentNumber === null) {
          throw customerDocumentRequired();
        }
        const model = await tx.bikeModel.findFirstOrThrow({
          where: { vehicles: { some: { id: input.vehicleId } } },
        });
        const riders = await this.checkRiders(
          tx,
          input.customerId,
          input.driverIds,
          model.licenseClass,
        );
        if (riders.lackingIds.length > 0 && !input.unlicensedAcknowledged) {
          throw unlicensedNotAcknowledged();
        }

        const now = this.clock.now();
        const conflicts = await findConflicts(
          tx,
          {
            vehicleId: input.vehicleId,
            pickupAt: new Date(input.pickupAt),
            returnAt: new Date(input.returnAt),
            excludeHoldId: input.holdId,
            excludeContractId: null,
          },
          now,
        );
        if (conflicts.length > 0 && !input.acknowledgeConflicts) throw scheduleConflict();

        const routedDistanceMeters = await citedDistance(tx, input.delivery, vehicle.locationId);
        const listed = {
          rentVnd: rentalPrice(model, holdDurationMinutes(input.pickupAt, input.returnAt)).totalVnd,
          deliveryFeeVnd:
            input.delivery === null
              ? 0
              : deliveryFee(settings.delivery, input.delivery.distanceMeters),
        };
        const adjustments = priceAdjustments(listed, {
          rentVnd: input.paperRentVnd,
          deliveryFeeVnd: input.paperDeliveryFeeVnd,
        });
        if (adjustments.length > 0 && input.adjustmentReason === '')
          throw adjustmentReasonRequired();
        if (input.payment.rentVnd > input.paperRentVnd) throw paymentTooHigh();

        const foreign = input.payment.foreignCash;
        const lines = [
          ...(input.paperDeliveryFeeVnd > 0
            ? [{ category: 'DELIVERY' as const, amountVnd: input.paperDeliveryFeeVnd }]
            : []),
          ...(input.payment.rentVnd > 0
            ? [{ category: 'RENT' as const, amountVnd: input.payment.rentVnd }]
            : []),
        ];
        // Foreign cash pays the delivery fee and the rent together: each line carries its share.
        const foreignParts =
          foreign === null
            ? []
            : splitForeignCash(
                foreign.amount,
                lines.map((line) => line.amountVnd),
              );
        const handoverPayments = lines.map((line, index) => {
          const part = foreignParts[index] ?? 0;
          return {
            ...line,
            method: input.payment.method,
            foreignCurrency: foreign === null || part === 0 ? null : foreign.currency,
            foreignAmount: foreign === null || part === 0 ? null : part,
            receivedById: actorId,
            receivedAt: now,
          };
        });
        const created = await tx.contract.create({
          data: {
            requestId: input.requestId,
            paperNumber: input.paperNumber,
            paperNumberKey: paperNumberKey(input.paperNumber),
            // What A2 held for the bike: a different km at handover is reported (§6.3.4).
            priorOdometerKm: vehicle.odometerKm,
            locationId: vehicle.locationId,
            customerId: input.customerId,
            vehicleId: input.vehicleId,
            pricedModelId: model.id,
            createdById: actorId,
            pickupAt: new Date(input.pickupAt),
            returnAt: new Date(input.returnAt),
            deliveryAddress: input.delivery?.address ?? null,
            deliveryDistanceMeters: input.delivery?.distanceMeters ?? null,
            deliveryRoutedDistanceMeters: input.delivery === null ? null : routedDistanceMeters,
            deliveryEstimateId: input.delivery?.estimateId ?? null,
            listedRentVnd: listed.rentVnd,
            listedDeliveryFeeVnd: listed.deliveryFeeVnd,
            paperRentVnd: input.paperRentVnd,
            paperDeliveryFeeVnd: input.paperDeliveryFeeVnd,
            adjustmentReason: input.adjustmentReason,
            helmets: input.itemsGiven.helmets,
            raincoats: input.itemsGiven.raincoats,
            registrationCopy: input.itemsGiven.registrationCopy,
            pickupOdometerKm: input.pickupOdometerKm,
            fuelPercent: input.fuelPercent,
            unlicensedDriver: riders.lackingIds.length > 0,
            note: input.note,
            drivers: { create: input.driverIds.map((driverId) => ({ driverId })) },
            adjustments: {
              create: adjustments.map((adjustment) => ({
                ...adjustment,
                reason: input.adjustmentReason,
                createdById: actorId,
              })),
            },
            payments: { create: handoverPayments },
            deposits:
              input.deposit.amountVnd > 0
                ? {
                    create: {
                      kind: 'RECEIVED',
                      amountVnd: input.deposit.amountVnd,
                      method: input.deposit.method,
                      byId: actorId,
                      at: now,
                    },
                  }
                : {},
          },
        });
        await tx.vehicle.update({
          where: { id: input.vehicleId },
          data: { odometerKm: input.pickupOdometerKm },
        });
        if (input.holdId !== null) {
          await tx.hold.update({
            where: { id: input.holdId },
            data: { status: 'CONVERTED', contractId: created.id },
          });
          await this.audit.record(tx, {
            actorId,
            action: 'HOLD_CONVERTED',
            entityType: 'Hold',
            entityId: input.holdId,
            before: { status: 'HELD' },
            after: { status: 'CONVERTED', contractId: created.id },
          });
        }
        const contract = await this.read(tx, created.id);
        await this.audit.record(tx, {
          actorId,
          action: 'CONTRACT_CREATED',
          entityType: 'Contract',
          entityId: contract.id,
          before: null,
          after: contract,
        });
        return { contract, created: true };
      });
    } catch (error) {
      if (!isUniqueViolation(error)) throw error;
      // The same request arrived twice at once: the other one saved it.
      const raced = await this.findByRequestId(input.requestId);
      if (raced) return { contract: raced, created: false };
      throw paperNumberTaken();
    }
  }

  /**
   * Corrects what was mistyped, the paper amounts and the deposit included (§6.3.4); never the
   * schedule or the bike, which addenda change. Logged before and after.
   */
  async update(actorId: string, id: string, input: UpdateContractRequest): Promise<Contract> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        // Locked as addenda and returns lock it: none of them interleaves with a correction.
        if (!(await lockContract(tx, id))) throw notFound('No such contract.');
        const current = await this.read(tx, id);
        if (current.status !== 'ACTIVE') throw contractNotActive();
        // A form opened before an addendum would write the old totals back: it must read again.
        if (Date.parse(input.updatedAt) !== Date.parse(current.updatedAt)) throw contractChanged();
        const model = await tx.bikeModel.findFirstOrThrow({
          where: { vehicles: { some: { id: current.vehicle.id } } },
        });
        const riders = await this.checkRiders(
          tx,
          current.customer.id,
          input.driverIds,
          model.licenseClass,
        );
        // Riders on the paper already were signed for at handover; one added now needs it too.
        const before = new Set(current.drivers.map((driver) => driver.id));
        const added = riders.lackingIds.filter((driverId) => !before.has(driverId));
        if (added.length > 0 && !input.unlicensedAcknowledged) throw unlicensedNotAcknowledged();
        // The handover's own adjustments follow corrected paper amounts; an extension keeps its own.
        const extensionExtra = current.extensions.reduce(
          (total, extension) => ({
            listed: total.listed + extension.listedExtraVnd,
            paper: total.paper + extension.paperExtraVnd,
          }),
          { listed: 0, paper: 0 },
        );
        const handoverAdjustments = priceAdjustments(
          {
            rentVnd: current.listedRentVnd - extensionExtra.listed,
            deliveryFeeVnd: current.listedDeliveryFeeVnd,
          },
          {
            rentVnd: input.paperRentVnd - extensionExtra.paper,
            deliveryFeeVnd: input.paperDeliveryFeeVnd,
          },
        );
        if (handoverAdjustments.length > 0 && input.adjustmentReason === '') {
          throw adjustmentReasonRequired();
        }
        await this.correctHandoverAdjustments(tx, actorId, id, {
          lines: handoverAdjustments,
          reason: input.adjustmentReason,
        });
        if (paperNumberKey(input.paperNumber) !== paperNumberKey(current.paperNumber)) {
          await assertPaperNumberUsable(tx, paperNumberKey(input.paperNumber));
        }
        await this.correctDeposit(tx, actorId, id, input.deposit);
        await tx.contract.update({
          where: { id },
          data: {
            paperRentVnd: input.paperRentVnd,
            paperDeliveryFeeVnd: input.paperDeliveryFeeVnd,
            adjustmentReason: input.adjustmentReason,
            paperNumber: input.paperNumber,
            paperNumberKey: paperNumberKey(input.paperNumber),
            helmets: input.itemsGiven.helmets,
            raincoats: input.itemsGiven.raincoats,
            registrationCopy: input.itemsGiven.registrationCopy,
            pickupOdometerKm: input.pickupOdometerKm,
            fuelPercent: input.fuelPercent,
            note: input.note,
            unlicensedDriver: current.unlicensedDriver || riders.lackingIds.length > 0,
            drivers: {
              deleteMany: {},
              create: input.driverIds.map((driverId) => ({ driverId })),
            },
          },
        });
        // The bike's odometer is the last handover's: a corrected km moves it only while no later
        // rental of the bike has moved it since.
        if (input.pickupOdometerKm !== current.pickupOdometerKm) {
          await tx.vehicle.updateMany({
            where: {
              id: firstVehicleId({
                vehicleId: current.vehicle.id,
                swaps: current.swaps.map((swap) => ({ fromVehicleId: swap.fromVehicle.id })),
              }),
              odometerKm: current.pickupOdometerKm,
            },
            data: { odometerKm: input.pickupOdometerKm },
          });
        }
        const contract = await this.read(tx, id);
        await this.audit.record(tx, {
          actorId,
          action: 'CONTRACT_UPDATED',
          entityType: 'Contract',
          entityId: id,
          before: current,
          after: contract,
        });
        return contract;
      });
    } catch (error) {
      if (isUniqueViolation(error)) throw paperNumberTaken();
      throw error;
    }
  }

  /**
   * A later payment, such as the next 30-day period of a long rental; or money given back, as a
   * negative amount with its reason. A returned contract still takes one (a correction).
   */
  async recordPayment(
    actorId: string,
    id: string,
    input: RecordPaymentRequest,
  ): Promise<SavedContract> {
    const saved = await this.findByPaymentRequestId(input.requestId);
    if (saved) return saved;
    try {
      return await this.prisma.$transaction(async (tx): Promise<SavedContract> => {
        // Locked as a return locks it: a payment never lands between its reading and its writing.
        if (!(await lockContract(tx, id))) throw notFound('No such contract.');
        // A copy of this request that was saving when this one arrived has committed by now.
        const resent = await this.findByPaymentRequestId(input.requestId, tx);
        if (resent) return resent;
        const payment = await tx.payment.create({
          data: {
            requestId: input.requestId,
            contractId: id,
            category: input.category,
            amountVnd: input.amountVnd,
            method: input.method,
            foreignCurrency: input.foreignCash?.currency ?? null,
            foreignAmount: input.foreignCash?.amount ?? null,
            note: input.note,
            receivedById: actorId,
            receivedAt: this.clock.now(),
          },
        });
        await this.audit.record(tx, {
          actorId,
          action: 'PAYMENT_RECORDED',
          entityType: 'Payment',
          entityId: payment.id,
          before: null,
          after: { contractId: id, ...input },
        });
        return { contract: await this.read(tx, id), created: true };
      });
    } catch (error) {
      if (!isUniqueViolation(error)) throw error;
      // The same request arrived twice at once: the other one saved it.
      const raced = await this.findByPaymentRequestId(input.requestId);
      if (raced) return raced;
      throw error;
    }
  }

  private async findByPaymentRequestId(
    requestId: string,
    db: Prisma.TransactionClient = this.prisma,
  ): Promise<SavedContract | null> {
    const row = await db.payment.findUnique({ where: { requestId }, select: { contractId: true } });
    return row ? { contract: await this.read(db, row.contractId), created: false } : null;
  }

  /**
   * The handover's discount and surcharge lines follow corrected paper amounts. A line the
   * correction leaves as it was (same line, kind and amount) keeps who gave it and when, and only
   * takes the new reason; the others go, and new ones are the corrector's (§6.3.2: the owner's list).
   */
  private async correctHandoverAdjustments(
    tx: Prisma.TransactionClient,
    actorId: string,
    contractId: string,
    next: { lines: readonly PriceAdjustment[]; reason: string },
  ): Promise<void> {
    const where = {
      contractId,
      extensionId: null,
      line: { in: ['RENT' as const, 'DELIVERY' as const] },
    };
    const saved = await tx.priceAdjustment.findMany({ where, orderBy: { id: 'asc' } });
    const keyOf = (line: { line: string; kind: string; amountVnd: number }) =>
      `${line.line}:${line.kind}:${line.amountVnd.toString()}`;
    const unmatched = [...saved];
    const created: PriceAdjustment[] = [];
    const reworded: string[] = [];
    for (const line of next.lines) {
      const at = unmatched.findIndex((row) => keyOf(row) === keyOf(line));
      if (at === -1) {
        created.push(line);
        continue;
      }
      const [kept] = unmatched.splice(at, 1);
      if (kept !== undefined && kept.reason !== next.reason) reworded.push(kept.id);
    }
    if (unmatched.length > 0) {
      await tx.priceAdjustment.deleteMany({
        where: { id: { in: unmatched.map((row) => row.id) } },
      });
    }
    if (reworded.length > 0) {
      await tx.priceAdjustment.updateMany({
        where: { id: { in: reworded } },
        data: { reason: next.reason },
      });
    }
    if (created.length > 0) {
      await tx.priceAdjustment.createMany({
        data: created.map((line) => ({
          ...line,
          contractId,
          reason: next.reason,
          createdById: actorId,
        })),
      });
    }
  }

  /** The deposit taken at handover, corrected; one forgotten then (0) is taken now. */
  private async correctDeposit(
    tx: Prisma.TransactionClient,
    actorId: string,
    contractId: string,
    deposit: UpdateContractRequest['deposit'],
  ): Promise<void> {
    const where = { contractId, kind: 'RECEIVED' as const };
    const { count } = await tx.depositMovement.updateMany({
      where,
      data: { amountVnd: deposit.amountVnd, method: deposit.method },
    });
    if (count === 0 && deposit.amountVnd > 0) {
      await tx.depositMovement.create({
        data: {
          ...where,
          amountVnd: deposit.amountVnd,
          method: deposit.method,
          byId: actorId,
          at: this.clock.now(),
        },
      });
    }
  }

  /** One contract as the api answers it, read inside the caller's transaction. */
  async read(db: Prisma.TransactionClient, id: string): Promise<Contract> {
    const row = await db.contract.findUnique({ where: { id }, include: CONTRACT_INCLUDE });
    if (!row) throw notFound('No such contract.');
    const kinds = await contractPhotoKinds(db, [row]);
    return toContract(row, kinds.get(id) ?? NO_PHOTOS, this.clock.now());
  }

  /** Every rider must be one of the guest's; returns the ones short of the model's licence. */
  private async checkRiders(
    tx: Prisma.TransactionClient,
    customerId: string,
    driverIds: readonly string[],
    required: Parameters<typeof licenseCovers>[1],
  ): Promise<CheckedRiders> {
    return { lackingIds: await ridersLacking(tx, customerId, driverIds, required) };
  }

  private async findByRequestId(
    requestId: string,
    db: Prisma.TransactionClient = this.prisma,
  ): Promise<Contract | null> {
    const row = await db.contract.findUnique({ where: { requestId }, select: { id: true } });
    return row ? this.read(db, row.id) : null;
  }
}
