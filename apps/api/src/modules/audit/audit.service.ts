import { Injectable } from '@nestjs/common';
import type { AuditAction, AuditEntityType } from '@motorent/contracts/audit';
import { Prisma } from '../../generated/prisma/client';

export interface AuditEntry {
  actorId: string;
  action: AuditAction;
  entityType: AuditEntityType;
  entityId: string;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
}

function toJson(
  value: Record<string, unknown> | null,
): Prisma.InputJsonValue | typeof Prisma.DbNull {
  return value === null ? Prisma.DbNull : (value as Prisma.InputJsonObject);
}

/**
 * Writes the audit log (spec §6.3.1) inside the caller's transaction, so a change and its record
 * commit or roll back together. Rows are never updated or deleted.
 */
@Injectable()
export class AuditService {
  async record(tx: Prisma.TransactionClient, entry: AuditEntry): Promise<void> {
    await tx.auditLog.create({
      data: {
        actorId: entry.actorId,
        action: entry.action,
        entityType: entry.entityType,
        entityId: entry.entityId,
        before: toJson(entry.before),
        after: toJson(entry.after),
        requestId: null,
      },
    });
  }
}
