import { BadRequestException, Injectable } from '@nestjs/common';
import {
  AUDIT_PAGE_SIZE,
  type AuditEntityType,
  type AuditLogEntry,
  type AuditLogPage,
  type AuditLogQuery,
} from '@motorent/contracts/audit';
import { ERROR_CODES } from '@motorent/contracts/errors';
import { addCalendarDays, shopDayStart } from '@motorent/contracts/shop-time';
import { PrismaService } from '../../database/prisma.service';
import type { Prisma } from '../../generated/prisma/client';

const CURSOR_SEPARATOR = '|';

/** The page cursor: the time and id of the last row shown, opaque to the screen. */
function encodeCursor(row: { createdAt: Date; id: string }): string {
  return Buffer.from(`${row.createdAt.toISOString()}${CURSOR_SEPARATOR}${row.id}`).toString(
    'base64url',
  );
}

function decodeCursor(cursor: string): { createdAt: Date; id: string } {
  const [time = '', id = ''] = Buffer.from(cursor, 'base64url')
    .toString('utf8')
    .split(CURSOR_SEPARATOR);
  const createdAt = new Date(time);
  if (Number.isNaN(createdAt.getTime()) || id === '') {
    throw new BadRequestException({
      code: ERROR_CODES.VALIDATION_FAILED,
      message: 'The page cursor is not one this list gave.',
      errors: [{ field: 'before', message: 'invalidCursor' }],
    });
  }
  return { createdAt, id };
}

/** Nhật ký (ADM-AUDIT01, owner): who did what and when, old and new values (§6.3.1, §6.3.4). */
@Injectable()
export class AuditLogsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: AuditLogQuery): Promise<AuditLogPage> {
    const where: Prisma.AuditLogWhereInput[] = [];
    if (query.actorId !== undefined) where.push({ actorId: query.actorId });
    if (query.entityType !== undefined) where.push({ entityType: query.entityType });
    if (query.entityId !== undefined) where.push({ entityId: query.entityId });
    if (query.action !== undefined) where.push({ action: query.action });
    if (query.from !== undefined) where.push({ createdAt: { gte: shopDayStart(query.from) } });
    if (query.to !== undefined) {
      where.push({ createdAt: { lt: shopDayStart(addCalendarDays(query.to, 1)) } });
    }
    if (query.before !== undefined) {
      const cursor = decodeCursor(query.before);
      where.push({
        OR: [
          { createdAt: { lt: cursor.createdAt } },
          { createdAt: cursor.createdAt, id: { lt: cursor.id } },
        ],
      });
    }
    const rows = await this.prisma.auditLog.findMany({
      where: { AND: where },
      include: { actor: { select: { id: true, displayName: true } } },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: AUDIT_PAGE_SIZE + 1,
    });
    const shown = rows.slice(0, AUDIT_PAGE_SIZE);
    const last = shown.at(-1);
    const labels = await this.labels(shown);
    return {
      data: shown.map((row): AuditLogEntry => ({
        id: row.id,
        action: row.action as AuditLogEntry['action'],
        entityType: row.entityType as AuditEntityType,
        entityId: row.entityId,
        label: labels.get(`${row.entityType}:${row.entityId}`) ?? null,
        actor: row.actor,
        before: row.before,
        after: row.after,
        createdAt: row.createdAt.toISOString(),
      })),
      nextCursor: rows.length > AUDIT_PAGE_SIZE && last !== undefined ? encodeCursor(last) : null,
    };
  }

  /** A readable name for each record shown: one query per kind of record on the page. */
  private async labels(
    rows: readonly { entityType: string; entityId: string }[],
  ): Promise<Map<string, string>> {
    const idsOf = (type: AuditEntityType) => [
      ...new Set(rows.filter((row) => row.entityType === type).map((row) => row.entityId)),
    ];
    const db = this.prisma;
    const named = async (
      type: AuditEntityType,
      find: (ids: string[]) => Promise<{ id: string; label: string }[]>,
    ): Promise<(readonly [string, string])[]> => {
      const ids = idsOf(type);
      if (ids.length === 0) return [];
      return (await find(ids)).map((row) => [`${type}:${row.id}`, row.label] as const);
    };
    const paperOf = (row: { id: string; contract: { paperNumber: string } }) => ({
      id: row.id,
      label: row.contract.paperNumber,
    });
    const contract = { select: { paperNumber: true } } as const;
    const groups = await Promise.all([
      named('Contract', async (ids) =>
        (
          await db.contract.findMany({
            where: { id: { in: ids } },
            select: { id: true, paperNumber: true },
          })
        ).map((row) => ({ id: row.id, label: row.paperNumber })),
      ),
      named('Customer', async (ids) =>
        (
          await db.customer.findMany({
            where: { id: { in: ids } },
            select: { id: true, fullName: true },
          })
        ).map((row) => ({ id: row.id, label: row.fullName })),
      ),
      named('Driver', async (ids) =>
        (
          await db.driver.findMany({
            where: { id: { in: ids } },
            select: { id: true, fullName: true },
          })
        ).map((row) => ({ id: row.id, label: row.fullName })),
      ),
      named('Hold', async (ids) =>
        (
          await db.hold.findMany({
            where: { id: { in: ids } },
            select: { id: true, customer: { select: { fullName: true } } },
          })
        ).map((row) => ({ id: row.id, label: row.customer.fullName })),
      ),
      named('Vehicle', async (ids) =>
        (
          await db.vehicle.findMany({
            where: { id: { in: ids } },
            select: { id: true, plate: true },
          })
        ).map((row) => ({ id: row.id, label: row.plate })),
      ),
      named('BikeModel', async (ids) =>
        (
          await db.bikeModel.findMany({
            where: { id: { in: ids } },
            select: { id: true, name: true },
          })
        ).map((row) => ({ id: row.id, label: row.name })),
      ),
      named('Location', async (ids) =>
        (
          await db.location.findMany({
            where: { id: { in: ids } },
            select: { id: true, name: true },
          })
        ).map((row) => ({ id: row.id, label: row.name })),
      ),
      named('FeeItem', async (ids) =>
        (
          await db.feeItem.findMany({
            where: { id: { in: ids } },
            select: { id: true, name: true },
          })
        ).map((row) => ({ id: row.id, label: row.name })),
      ),
      named('User', async (ids) =>
        (
          await db.user.findMany({
            where: { id: { in: ids } },
            select: { id: true, displayName: true },
          })
        ).map((row) => ({ id: row.id, label: row.displayName })),
      ),
      named('Payment', async (ids) =>
        (
          await db.payment.findMany({ where: { id: { in: ids } }, select: { id: true, contract } })
        ).map(paperOf),
      ),
      named('ContractExtension', async (ids) =>
        (
          await db.contractExtension.findMany({
            where: { id: { in: ids } },
            select: { id: true, contract },
          })
        ).map(paperOf),
      ),
      named('VehicleSwap', async (ids) =>
        (
          await db.vehicleSwap.findMany({
            where: { id: { in: ids } },
            select: { id: true, contract },
          })
        ).map(paperOf),
      ),
      named('ContractReturn', async (ids) =>
        (
          await db.contractReturn.findMany({
            where: { id: { in: ids } },
            select: { id: true, contract },
          })
        ).map(paperOf),
      ),
      named('CashClosing', async (ids) =>
        (
          await db.cashClosing.findMany({
            where: { id: { in: ids } },
            select: { id: true, user: { select: { displayName: true } } },
          })
        ).map((row) => ({ id: row.id, label: row.user.displayName })),
      ),
    ]);
    return new Map(groups.flat());
  }
}
