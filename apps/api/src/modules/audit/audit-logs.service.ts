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

  /** A readable name for each record shown, one query per kind of record. */
  private async labels(
    rows: readonly { entityType: string; entityId: string }[],
  ): Promise<Map<string, string>> {
    const idsOf = (type: AuditEntityType) => [
      ...new Set(rows.filter((row) => row.entityType === type).map((row) => row.entityId)),
    ];
    const [contracts, customers, holds, vehicles, users, payments] = await Promise.all([
      this.prisma.contract.findMany({
        where: { id: { in: idsOf('Contract') } },
        select: { id: true, paperNumber: true },
      }),
      this.prisma.customer.findMany({
        where: { id: { in: idsOf('Customer') } },
        select: { id: true, fullName: true },
      }),
      this.prisma.hold.findMany({
        where: { id: { in: idsOf('Hold') } },
        select: { id: true, customer: { select: { fullName: true } } },
      }),
      this.prisma.vehicle.findMany({
        where: { id: { in: idsOf('Vehicle') } },
        select: { id: true, plate: true },
      }),
      this.prisma.user.findMany({
        where: { id: { in: idsOf('User') } },
        select: { id: true, displayName: true },
      }),
      this.prisma.payment.findMany({
        where: { id: { in: idsOf('Payment') } },
        select: { id: true, contract: { select: { paperNumber: true } } },
      }),
    ]);
    return new Map<string, string>([
      ...contracts.map((row) => [`Contract:${row.id}`, row.paperNumber] as const),
      ...customers.map((row) => [`Customer:${row.id}`, row.fullName] as const),
      ...holds.map((row) => [`Hold:${row.id}`, row.customer.fullName] as const),
      ...vehicles.map((row) => [`Vehicle:${row.id}`, row.plate] as const),
      ...users.map((row) => [`User:${row.id}`, row.displayName] as const),
      ...payments.map((row) => [`Payment:${row.id}`, row.contract.paperNumber] as const),
    ]);
  }
}
