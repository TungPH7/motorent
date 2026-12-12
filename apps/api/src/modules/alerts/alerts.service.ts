import { Injectable } from '@nestjs/common';
import {
  BACKUP_STALE_AFTER_HOURS,
  PAPER_NUMBER_ALERT_MAX_LIST,
  PHOTOS_ALERT_AFTER_MINUTES,
  PHOTOS_ALERT_RETURNED_DAYS,
  type AcknowledgeAlertRequest,
  type Alert,
  type AlertList,
} from '@motorent/contracts/alerts';
import { missingPhotoKinds, type PhotoKind } from '@motorent/contracts/photos';
import type { Role } from '@motorent/contracts/roles';
import { shopDateOf, shopDayStart } from '@motorent/contracts/shop-time';
import { Clock } from '../../common/clock/clock';
import { isUniqueViolation, notFound } from '../../common/errors/http-errors';
import { bookStates } from '../../common/schedule/paper-books';
import { contractPhotoKinds, NO_PHOTOS } from '../../common/schedule/photo-kinds';
import { PrismaService } from '../../database/prisma.service';
import { AuditService } from '../audit/audit.service';

const MS_PER_MINUTE = 60_000;
const MS_PER_HOUR = 60 * MS_PER_MINUTE;
const MS_PER_DAY = 24 * MS_PER_HOUR;

type AlertOf<K extends Alert['kind']> = Extract<Alert, { kind: K }>;

/** Who asks: their id and role. */
export interface AlertReader {
  id: string;
  role: Role;
}

const byTime =
  <T>(time: (item: T) => string) =>
  (a: T, b: T) =>
    time(a).localeCompare(time(b));

/**
 * The alerts of spec §6.3.3–6.3.4, read from the data each time (no job, nothing stored): photos
 * still missing, km that differ, skipped paper numbers, cash not closed or not confirmed, backups.
 */
@Injectable()
export class AlertsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: Clock,
    private readonly audit: AuditService,
  ) {}

  async list(reader: AlertReader): Promise<AlertList> {
    const now = this.clock.now();
    const owner = reader.role === 'OWNER';
    const [backup, toConfirm, notClosed, photos, km, books] = await Promise.all([
      owner ? this.backupStale(now) : [],
      owner ? this.cashToConfirm() : [],
      this.cashNotClosed(now, owner ? undefined : reader.id),
      this.photosMissing(now),
      owner ? this.odometerMismatches() : [],
      owner ? this.paperNumbersMissing() : [],
    ]);
    return { data: [...backup, ...toConfirm, ...notClosed, ...photos, ...km, ...books] };
  }

  /** "Đã xem" on a km mismatch: 201, or 200 when it was seen already. */
  async acknowledge(actorId: string, input: AcknowledgeAlertRequest): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      const seen = await tx.alertAcknowledgement.findUnique({
        where: { kind_subjectId: { kind: input.kind, subjectId: input.subjectId } },
      });
      if (seen !== null) return false;
      const [contract, swap] = await Promise.all([
        tx.contract.findUnique({
          where: { id: input.subjectId },
          select: { priorOdometerKm: true, pickupOdometerKm: true },
        }),
        tx.vehicleSwap.findUnique({
          where: { id: input.subjectId },
          select: { toPriorOdometerKm: true, toOdometerKm: true },
        }),
      ]);
      const mismatch =
        (contract !== null &&
          contract.priorOdometerKm !== null &&
          contract.priorOdometerKm !== contract.pickupOdometerKm) ||
        (swap !== null &&
          swap.toPriorOdometerKm !== null &&
          swap.toPriorOdometerKm !== swap.toOdometerKm);
      if (!mismatch) throw notFound('No km mismatch to mark as seen.');
      try {
        const row = await tx.alertAcknowledgement.create({ data: { ...input, byId: actorId } });
        await this.audit.record(tx, {
          actorId,
          action: 'ALERT_ACKNOWLEDGED',
          entityType: 'AlertAcknowledgement',
          entityId: row.id,
          before: null,
          after: row,
        });
        return true;
      } catch (error) {
        if (isUniqueViolation(error)) return false;
        throw error;
      }
    });
  }

  private async backupStale(now: Date): Promise<AlertOf<'BACKUP_STALE'>[]> {
    const last = await this.prisma.backupRun.findFirst({
      orderBy: { finishedAt: 'desc' },
      select: { finishedAt: true },
    });
    const staleBefore = now.getTime() - BACKUP_STALE_AFTER_HOURS * MS_PER_HOUR;
    if (last !== null && last.finishedAt.getTime() >= staleBefore) return [];
    return [
      {
        kind: 'BACKUP_STALE',
        id: 'BACKUP_STALE:backup',
        lastAt: last?.finishedAt.toISOString() ?? null,
      },
    ];
  }

  private async cashToConfirm(): Promise<AlertOf<'CASH_TO_CONFIRM'>[]> {
    const closings = await this.prisma.cashClosing.findMany({
      where: { confirmedAt: null },
      include: { user: { select: { id: true, displayName: true } } },
      orderBy: [{ submittedAt: 'asc' }, { id: 'asc' }],
    });
    return closings.map((closing) => ({
      kind: 'CASH_TO_CONFIRM',
      id: `CASH_TO_CONFIRM:${closing.id}`,
      closingId: closing.id,
      user: closing.user,
      countedVnd: closing.countedVnd,
      differenceVnd: closing.differenceVnd,
      submittedAt: closing.submittedAt.toISOString(),
    }));
  }

  /** People holding cash from before today that no closing took in; staff only see their own. */
  private async cashNotClosed(
    now: Date,
    onlyUserId: string | undefined,
  ): Promise<AlertOf<'CASH_NOT_CLOSED'>[]> {
    const todayStart = shopDayStart(shopDateOf(now));
    const users = await this.prisma.user.findMany({
      where: onlyUserId === undefined ? {} : { id: onlyUserId },
      select: {
        id: true,
        displayName: true,
        cashClosings: { orderBy: { untilAt: 'desc' }, take: 1, select: { untilAt: true } },
      },
    });
    const alerts = await Promise.all(
      users.map(async (user) => {
        const after = user.cashClosings[0]?.untilAt;
        const window = { ...(after === undefined ? {} : { gt: after }), lt: todayStart };
        const [payment, deposit] = await Promise.all([
          this.prisma.payment.findFirst({
            where: { receivedById: user.id, method: 'CASH', receivedAt: window },
            orderBy: { receivedAt: 'asc' },
            select: { receivedAt: true },
          }),
          this.prisma.depositMovement.findFirst({
            where: {
              byId: user.id,
              method: 'CASH',
              kind: { in: ['RECEIVED', 'REFUNDED'] },
              at: window,
            },
            orderBy: { at: 'asc' },
            select: { at: true },
          }),
        ]);
        const times = [payment?.receivedAt, deposit?.at].filter(
          (time): time is Date => time !== undefined,
        );
        if (times.length === 0) return null;
        const since = new Date(Math.min(...times.map((time) => time.getTime())));
        const alert: AlertOf<'CASH_NOT_CLOSED'> = {
          kind: 'CASH_NOT_CLOSED',
          id: `CASH_NOT_CLOSED:${user.id}`,
          user: { id: user.id, displayName: user.displayName },
          since: since.toISOString(),
        };
        return alert;
      }),
    );
    return alerts
      .filter((alert): alert is AlertOf<'CASH_NOT_CLOSED'> => alert !== null)
      .sort(byTime((alert) => alert.since));
  }

  /** Required photos of an occasion still missing two hours after it was saved (§6.3.3). */
  private async photosMissing(now: Date): Promise<AlertOf<'PHOTOS_MISSING'>[]> {
    const returnedSince = new Date(now.getTime() - PHOTOS_ALERT_RETURNED_DAYS * MS_PER_DAY);
    const cutoff = now.getTime() - PHOTOS_ALERT_AFTER_MINUTES * MS_PER_MINUTE;
    const contracts = await this.prisma.contract.findMany({
      where: {
        OR: [
          { status: 'ACTIVE' },
          { status: 'RETURNED', return: { is: { returnedAt: { gte: returnedSince } } } },
        ],
      },
      select: {
        id: true,
        paperNumber: true,
        createdAt: true,
        return: { select: { createdAt: true } },
        swaps: { select: { id: true, createdAt: true } },
      },
    });
    const kinds = await contractPhotoKinds(this.prisma, contracts);
    const alerts: AlertOf<'PHOTOS_MISSING'>[] = [];
    const add = (
      occasion: AlertOf<'PHOTOS_MISSING'>['occasion'],
      subject: string,
      contract: { id: string; paperNumber: string },
      since: Date,
      missing: readonly PhotoKind[],
    ) => {
      if (missing.length === 0 || since.getTime() > cutoff) return;
      alerts.push({
        kind: 'PHOTOS_MISSING',
        id: `PHOTOS_MISSING:${occasion}:${subject}`,
        occasion,
        contract,
        since: since.toISOString(),
        missingKinds: [...new Set(missing)],
      });
    };
    for (const row of contracts) {
      const photos = kinds.get(row.id) ?? NO_PHOTOS;
      const contract = { id: row.id, paperNumber: row.paperNumber };
      add(
        'CONTRACT',
        row.id,
        contract,
        row.createdAt,
        missingPhotoKinds('CONTRACT', photos.handover),
      );
      if (row.return !== null) {
        add(
          'RETURN',
          row.id,
          contract,
          row.return.createdAt,
          missingPhotoKinds('RETURN', photos.return),
        );
      }
      for (const swap of row.swaps) {
        const sides = photos.swaps.get(swap.id) ?? { old: [], new: [] };
        add('SWAP', swap.id, contract, swap.createdAt, [
          ...missingPhotoKinds('SWAP_OLD', sides.old),
          ...missingPhotoKinds('SWAP_NEW', sides.new),
        ]);
      }
    }
    return alerts.sort(byTime((alert) => alert.since));
  }

  /** Km entered at a handover or a swap that differ from what A2 held for the bike (§6.3.4). */
  private async odometerMismatches(): Promise<AlertOf<'ODOMETER_MISMATCH'>[]> {
    const [seen, contracts, swaps] = await Promise.all([
      this.prisma.alertAcknowledgement.findMany({
        where: { kind: 'ODOMETER_MISMATCH' },
        select: { subjectId: true },
      }),
      this.prisma.contract.findMany({
        where: { priorOdometerKm: { not: null } },
        select: {
          id: true,
          paperNumber: true,
          priorOdometerKm: true,
          pickupOdometerKm: true,
          createdAt: true,
          vehicle: { select: { plate: true } },
          swaps: {
            orderBy: { swappedAt: 'asc' },
            take: 1,
            select: { fromVehicle: { select: { plate: true } } },
          },
        },
      }),
      this.prisma.vehicleSwap.findMany({
        where: { toPriorOdometerKm: { not: null } },
        select: {
          id: true,
          toPriorOdometerKm: true,
          toOdometerKm: true,
          swappedAt: true,
          toVehicle: { select: { plate: true } },
          contract: { select: { id: true, paperNumber: true } },
        },
      }),
    ]);
    const acknowledged = new Set(seen.map((row) => row.subjectId));
    const alerts: AlertOf<'ODOMETER_MISMATCH'>[] = [];
    for (const row of contracts) {
      if (row.priorOdometerKm === null || row.priorOdometerKm === row.pickupOdometerKm) continue;
      if (acknowledged.has(row.id)) continue;
      alerts.push({
        kind: 'ODOMETER_MISMATCH',
        id: `ODOMETER_MISMATCH:${row.id}`,
        occasion: 'HANDOVER',
        subjectId: row.id,
        contract: { id: row.id, paperNumber: row.paperNumber },
        // The bike handed over first: the one a later swap took back, or the current one.
        plate: row.swaps[0]?.fromVehicle.plate ?? row.vehicle.plate,
        recordedKm: row.priorOdometerKm,
        enteredKm: row.pickupOdometerKm,
        at: row.createdAt.toISOString(),
      });
    }
    for (const swap of swaps) {
      if (swap.toPriorOdometerKm === null || swap.toPriorOdometerKm === swap.toOdometerKm) continue;
      if (acknowledged.has(swap.id)) continue;
      alerts.push({
        kind: 'ODOMETER_MISMATCH',
        id: `ODOMETER_MISMATCH:${swap.id}`,
        occasion: 'SWAP',
        subjectId: swap.id,
        contract: swap.contract,
        plate: swap.toVehicle.plate,
        recordedKm: swap.toPriorOdometerKm,
        enteredKm: swap.toOdometerKm,
        at: swap.swappedAt.toISOString(),
      });
    }
    return alerts.sort(byTime((alert) => alert.at));
  }

  private async paperNumbersMissing(): Promise<AlertOf<'PAPER_NUMBER_MISSING'>[]> {
    const states = await bookStates(this.prisma);
    return states
      .filter((state) => state.missing.length > 0)
      .map((state) => ({
        kind: 'PAPER_NUMBER_MISSING',
        id: `PAPER_NUMBER_MISSING:${state.book.id}`,
        book: { id: state.book.id, prefix: state.book.prefix },
        numbers: state.missing.slice(0, PAPER_NUMBER_ALERT_MAX_LIST),
        count: state.missing.length,
      }));
  }
}
