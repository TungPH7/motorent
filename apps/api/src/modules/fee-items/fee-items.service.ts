import { Injectable } from '@nestjs/common';
import type {
  CreateFeeItemRequest,
  FeeItem,
  FeeItemListResponse,
  UpdateFeeItemRequest,
} from '@motorent/contracts/fee-items';
import { notFound } from '../../common/errors/http-errors';
import { PrismaService } from '../../database/prisma.service';
import type { FeeItem as FeeItemRow } from '../../generated/prisma/client';
import { AuditService } from '../audit/audit.service';

export function toFeeItem(row: FeeItemRow): FeeItem {
  return {
    id: row.id,
    name: row.name,
    amountVnd: row.amountVnd,
    isActive: row.isActive,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

@Injectable()
export class FeeItemsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async list(): Promise<FeeItemListResponse> {
    const rows = await this.prisma.feeItem.findMany({ orderBy: { createdAt: 'asc' } });
    return { data: rows.map(toFeeItem) };
  }

  create(actorId: string, input: CreateFeeItemRequest): Promise<FeeItem> {
    return this.prisma.$transaction(async (tx) => {
      const item = toFeeItem(await tx.feeItem.create({ data: input }));
      await this.audit.record(tx, {
        actorId,
        action: 'FEE_ITEM_CREATED',
        entityType: 'FeeItem',
        entityId: item.id,
        before: null,
        after: item,
      });
      return item;
    });
  }

  update(actorId: string, id: string, input: UpdateFeeItemRequest): Promise<FeeItem> {
    return this.prisma.$transaction(async (tx) => {
      const current = await tx.feeItem.findUnique({ where: { id } });
      if (!current) throw notFound('No such fee item.');
      const item = toFeeItem(await tx.feeItem.update({ where: { id }, data: input }));
      await this.audit.record(tx, {
        actorId,
        action: 'FEE_ITEM_UPDATED',
        entityType: 'FeeItem',
        entityId: id,
        before: toFeeItem(current),
        after: item,
      });
      return item;
    });
  }
}
