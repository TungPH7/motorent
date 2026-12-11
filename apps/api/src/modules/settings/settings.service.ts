import { Injectable } from '@nestjs/common';
import {
  openingHoursSchema,
  type ShopSettings,
  type UpdateShopSettingsRequest,
} from '@motorent/contracts/settings';
import { isUniqueViolation } from '../../common/errors/http-errors';
import { PrismaService } from '../../database/prisma.service';
import { Prisma, type ShopSettings as ShopSettingsRow } from '../../generated/prisma/client';
import { AuditService } from '../audit/audit.service';
import { DEFAULT_DELIVERY_RULE, SHOP_SETTINGS_ID } from './settings.defaults';

type Db = Prisma.TransactionClient | PrismaService;

export function toShopSettings(row: ShopSettingsRow): ShopSettings {
  return {
    shopName: row.shopName,
    shortName: row.shortName,
    phone: row.phone,
    address: row.address,
    email: row.email,
    // Written only through the validated request schema; parsing again keeps the type honest.
    openingHours: openingHoursSchema.nullable().parse(row.openingHours),
    delivery: {
      freeDistanceMeters: row.deliveryFreeMeters,
      feePerKmVnd: row.deliveryFeePerKmVnd,
    },
  };
}

/** The settings row, created with the defaults the first time anyone asks. */
async function ensureRow(db: Db): Promise<ShopSettingsRow> {
  const where = { id: SHOP_SETTINGS_ID };
  try {
    return await db.shopSettings.upsert({
      where,
      update: {},
      create: {
        id: SHOP_SETTINGS_ID,
        deliveryFreeMeters: DEFAULT_DELIVERY_RULE.freeDistanceMeters,
        deliveryFeePerKmVnd: DEFAULT_DELIVERY_RULE.feePerKmVnd,
      },
    });
  } catch (error) {
    // Two first requests at once: the other one created it.
    if (isUniqueViolation(error)) return db.shopSettings.findUniqueOrThrow({ where });
    throw error;
  }
}

@Injectable()
export class SettingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async get(): Promise<ShopSettings> {
    return toShopSettings(await ensureRow(this.prisma));
  }

  update(actorId: string, input: UpdateShopSettingsRequest): Promise<ShopSettings> {
    return this.prisma.$transaction(async (tx) => {
      const before = toShopSettings(await ensureRow(tx));
      const row = await tx.shopSettings.update({
        where: { id: SHOP_SETTINGS_ID },
        data: {
          shopName: input.shopName,
          shortName: input.shortName,
          phone: input.phone,
          address: input.address,
          email: input.email,
          openingHours: input.openingHours ?? Prisma.DbNull,
          deliveryFreeMeters: input.delivery.freeDistanceMeters,
          deliveryFeePerKmVnd: input.delivery.feePerKmVnd,
        },
      });
      const after = toShopSettings(row);
      await this.audit.record(tx, {
        actorId,
        action: 'SETTINGS_UPDATED',
        entityType: 'ShopSettings',
        entityId: String(SHOP_SETTINGS_ID),
        before,
        after,
      });
      return after;
    });
  }
}
