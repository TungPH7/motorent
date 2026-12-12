import { Injectable } from '@nestjs/common';
import type { CalendarQuery, CalendarResponse } from '@motorent/contracts/calendar';
import {
  holdIsOverdue,
  type CancelHoldRequest,
  type CreateHoldRequest,
  type Hold,
  type ParsedHoldCheckRequest,
  type HoldCheckResponse,
  type HoldListQuery,
  type HoldListResponse,
} from '@motorent/contracts/holds';
import { Clock } from '../../common/clock/clock';
import { findConflicts, rentalSegments, shownUntil } from '../../common/schedule/find-conflicts';
import { notFound } from '../../common/errors/http-errors';
import { PrismaService } from '../../database/prisma.service';
import { lockHold, lockVehicle } from '../../database/reference-locks';
import type { Prisma } from '../../generated/prisma/client';
import { AuditService } from '../audit/audit.service';
import { citedDistance } from '../../common/schedule/cited-distance';
import { photoKindsByOwner } from '../../common/schedule/photo-kinds';
import {
  holdClosed,
  scheduleConflict,
  vehicleInactive,
} from '../../common/schedule/schedule-errors';
import { contractIsOverdue } from '@motorent/contracts/contracts';
import { missingPhotoKinds } from '@motorent/contracts/photos';
import { HOLD_INCLUDE, toHold } from './schedule.rules';

/** Cancelled or converted holds only grow; the list shows the latest of them. */
const CLOSED_HOLDS_LIMIT = 50;

@Injectable()
export class HoldsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly clock: Clock,
  ) {}

  /** Held bikes by pick-up time, soonest first; cancelled or converted ones latest first. */
  async list(query: HoldListQuery): Promise<HoldListResponse> {
    const held = query.status === 'HELD';
    const rows = await this.prisma.hold.findMany({
      where: {
        status: query.status,
        ...(query.customerId === undefined ? {} : { customerId: query.customerId }),
      },
      include: HOLD_INCLUDE,
      orderBy: { pickupAt: held ? 'asc' : 'desc' },
      ...(held ? {} : { take: CLOSED_HOLDS_LIMIT }),
    });
    const now = this.clock.now();
    return { data: rows.map((row) => toHold(row, now)) };
  }

  async get(id: string): Promise<Hold> {
    const row = await this.prisma.hold.findUnique({ where: { id }, include: HOLD_INCLUDE });
    if (!row) throw notFound('No such hold.');
    return toHold(row, this.clock.now());
  }

  /** What would clash with a hold over this time, for the warning A2 shows before saving. */
  async check(input: ParsedHoldCheckRequest): Promise<HoldCheckResponse> {
    const vehicle = await this.prisma.vehicle.findUnique({
      where: { id: input.vehicleId },
      select: { id: true },
    });
    if (!vehicle) throw notFound('No such vehicle.');
    const conflicts = await findConflicts(
      this.prisma,
      {
        vehicleId: input.vehicleId,
        pickupAt: new Date(input.pickupAt),
        returnAt: new Date(input.returnAt),
        excludeHoldId: input.holdId,
        excludeContractId: input.contractId,
      },
      this.clock.now(),
    );
    return { conflicts };
  }

  create(actorId: string, input: CreateHoldRequest): Promise<Hold> {
    return this.prisma.$transaction(async (tx) => {
      const routedDistanceMeters = await this.assertBookable(tx, input, null);
      const row = await tx.hold.create({
        data: { ...this.toData(input, routedDistanceMeters), createdById: actorId },
        include: HOLD_INCLUDE,
      });
      const hold = toHold(row, this.clock.now());
      await this.audit.record(tx, {
        actorId,
        action: 'HOLD_CREATED',
        entityType: 'Hold',
        entityId: hold.id,
        before: null,
        after: hold,
      });
      return hold;
    });
  }

  /** Replaces a hold that is still held; the schedule is checked again without the hold itself. */
  update(actorId: string, id: string, input: CreateHoldRequest): Promise<Hold> {
    return this.prisma.$transaction(async (tx) => {
      await this.lockOpenHold(tx, id);
      const current = await tx.hold.findUniqueOrThrow({ where: { id }, include: HOLD_INCLUDE });
      const routedDistanceMeters = await this.assertBookable(tx, input, id);
      const row = await tx.hold.update({
        where: { id },
        data: this.toData(input, routedDistanceMeters),
        include: HOLD_INCLUDE,
      });
      const now = this.clock.now();
      const hold = toHold(row, now);
      await this.audit.record(tx, {
        actorId,
        action: 'HOLD_UPDATED',
        entityType: 'Hold',
        entityId: id,
        before: toHold(current, now),
        after: hold,
      });
      return hold;
    });
  }

  cancel(actorId: string, id: string, input: CancelHoldRequest): Promise<Hold> {
    return this.prisma.$transaction(async (tx) => {
      await this.lockOpenHold(tx, id);
      const current = await tx.hold.findUniqueOrThrow({ where: { id }, include: HOLD_INCLUDE });
      const now = this.clock.now();
      const row = await tx.hold.update({
        where: { id },
        data: { status: 'CANCELLED', cancelReason: input.reason, cancelledAt: now },
        include: HOLD_INCLUDE,
      });
      const hold = toHold(row, now);
      await this.audit.record(tx, {
        actorId,
        action: 'HOLD_CANCELLED',
        entityType: 'Hold',
        entityId: id,
        before: toHold(current, now),
        after: hold,
      });
      return hold;
    });
  }

  /**
   * Every bike in use, and what holds or rents each of them over the window. A late rental shows
   * while the bike is out, even when its expected return is before the window.
   */
  async calendar(query: CalendarQuery): Promise<CalendarResponse> {
    const now = this.clock.now();
    const from = new Date(query.from);
    const to = new Date(query.to);
    const [vehicles, holds, contracts] = await Promise.all([
      this.prisma.vehicle.findMany({
        where: { isActive: true },
        orderBy: { createdAt: 'asc' },
        select: {
          id: true,
          plate: true,
          technicalStatus: true,
          bikeModel: { select: { name: true } },
        },
      }),
      this.prisma.hold.findMany({
        where: {
          status: 'HELD',
          vehicle: { isActive: true },
          pickupAt: { lt: to },
          returnAt: { gt: from },
        },
        include: { customer: { select: { fullName: true } } },
        orderBy: { pickupAt: 'asc' },
      }),
      this.prisma.contract.findMany({
        where: { status: 'ACTIVE', pickupAt: { lt: to } },
        include: {
          customer: { select: { fullName: true } },
          swaps: {
            select: { swappedAt: true, fromVehicleId: true, toVehicleId: true },
            orderBy: { swappedAt: 'asc' },
          },
        },
        orderBy: { pickupAt: 'asc' },
      }),
    ]);
    const active = new Set(vehicles.map((vehicle) => vehicle.id));
    // One entry per bike of a rental: a swap ends the old bike's part and starts the new one's.
    const segments = contracts.flatMap((contract) => {
      const parts = rentalSegments(contract, now);
      return parts.map((segment, index) => ({
        contract,
        segment,
        index,
        isLast: index === parts.length - 1,
      }));
    });
    const shown = segments.filter(
      ({ segment }) =>
        active.has(segment.vehicleId) &&
        Date.parse(segment.from) < to.getTime() &&
        Date.parse(segment.until) > from.getTime(),
    );
    const photoKinds = await photoKindsByOwner(this.prisma, 'CONTRACT', [
      ...new Set(shown.map(({ contract }) => contract.id)),
    ]);
    return {
      vehicles: vehicles.map((vehicle) => ({
        id: vehicle.id,
        plate: vehicle.plate,
        bikeModelName: vehicle.bikeModel.name,
        technicalStatus: vehicle.technicalStatus,
      })),
      entries: [
        ...holds.map((hold) => {
          const pickupAt = hold.pickupAt.toISOString();
          return {
            kind: 'HOLD' as const,
            holdId: hold.id,
            vehicleId: hold.vehicleId,
            customerName: hold.customer.fullName,
            pickupAt,
            returnAt: hold.returnAt.toISOString(),
            overdue: holdIsOverdue({ status: hold.status, pickupAt }, now),
          };
        }),
        ...shown.map(({ contract, segment, index, isLast }) => ({
          kind: 'CONTRACT' as const,
          contractId: contract.id,
          vehicleId: segment.vehicleId,
          customerName: contract.customer.fullName,
          pickupAt: segment.from,
          returnAt: shownUntil(segment, isLast, contract.returnAt),
          overdue:
            isLast &&
            contractIsOverdue(
              { status: contract.status, returnAt: contract.returnAt.toISOString() },
              now,
            ),
          missingPhotos:
            missingPhotoKinds('CONTRACT', photoKinds.get(contract.id) ?? []).length > 0,
          returned: false,
          segment: index,
        })),
      ],
    };
  }

  private async lockOpenHold(tx: Prisma.TransactionClient, id: string): Promise<void> {
    const hold = await lockHold(tx, id);
    if (!hold) throw notFound('No such hold.');
    if (hold.status !== 'HELD') throw holdClosed();
  }

  /**
   * The bike must be in use and the guest must exist; a clash is refused unless staff confirmed it.
   * The vehicle row stays locked until the transaction ends, so a second hold on it waits and then
   * sees this one. Returns the service distance of the delivery estimate the hold cites, if any.
   */
  private async assertBookable(
    tx: Prisma.TransactionClient,
    input: CreateHoldRequest,
    holdId: string | null,
  ): Promise<number | null> {
    const vehicle = await lockVehicle(tx, input.vehicleId);
    if (!vehicle) throw notFound('No such vehicle.');
    if (!vehicle.isActive) throw vehicleInactive();
    const customer = await tx.customer.findUnique({
      where: { id: input.customerId },
      select: { id: true },
    });
    if (!customer) throw notFound('No such customer.');
    const routedDistanceMeters = await citedDistance(tx, input.delivery, vehicle.locationId);
    const conflicts = await findConflicts(
      tx,
      {
        vehicleId: input.vehicleId,
        pickupAt: new Date(input.pickupAt),
        returnAt: new Date(input.returnAt),
        excludeHoldId: holdId,
        excludeContractId: null,
      },
      this.clock.now(),
    );
    if (conflicts.length > 0 && !input.acknowledgeConflicts) throw scheduleConflict();
    return routedDistanceMeters;
  }

  private toData(input: CreateHoldRequest, routedDistanceMeters: number | null) {
    return {
      vehicleId: input.vehicleId,
      customerId: input.customerId,
      pickupAt: new Date(input.pickupAt),
      returnAt: new Date(input.returnAt),
      deliveryAddress: input.delivery?.address ?? null,
      deliveryDistanceMeters: input.delivery?.distanceMeters ?? null,
      routedDistanceMeters: input.delivery === null ? null : routedDistanceMeters,
      deliveryEstimateId: input.delivery?.estimateId ?? null,
      note: input.note,
    };
  }
}
