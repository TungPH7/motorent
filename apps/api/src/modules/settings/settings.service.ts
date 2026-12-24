import { Injectable, Logger } from '@nestjs/common';
import {
  CHAT_APPS,
  chatAppSchema,
  resolveSecondApps,
  type ChatChannel,
} from '@motorent/contracts/chat';
import {
  openingHoursSchema,
  type ShopSettings,
  type UpdateChatSettingsRequest,
  type UpdateMeasurementSettingsRequest,
  type UpdateShopSettingsRequest,
  type UpdateThemeSettingsRequest,
} from '@motorent/contracts/settings';
import type { MeasurementSettings } from '@motorent/contracts/measurement';
import {
  DEFAULT_THEME_SETTINGS,
  themeSettingsSchema,
  type ThemeSettings,
} from '@motorent/contracts/themes';
import { z } from 'zod';
import type { AuditAction } from '@motorent/contracts/audit';
import { isUniqueViolation } from '../../common/errors/http-errors';
import { PrismaService } from '../../database/prisma.service';
import { Prisma, type ShopSettings as ShopSettingsRow } from '../../generated/prisma/client';
import { AuditService } from '../audit/audit.service';
import { DEFAULT_DELIVERY_RULE, SHOP_SETTINGS_ID } from './settings.defaults';

/** Stars are stored in tenths (4.8 is 48). */
const RATING_TENTHS = 10;

type Db = Prisma.TransactionClient | PrismaService;

const storedChannelsSchema = z
  .array(z.object({ app: chatAppSchema, handle: z.string(), enabled: z.boolean() }))
  .nullable();

/** Every app in order: one never saved (or added since) starts switched off. */
function toChatChannels(stored: Prisma.JsonValue): ChatChannel[] {
  const channels = storedChannelsSchema.parse(stored) ?? [];
  return CHAT_APPS.map(
    (app) => channels.find((channel) => channel.app === app) ?? { app, handle: '', enabled: false },
  );
}

/** The point and the rating are stored in pairs: the database refuses half of either. */
function toMapPoint(row: ShopSettingsRow): ShopSettings['mapPoint'] {
  return row.mapLat === null || row.mapLng === null ? null : { lat: row.mapLat, lng: row.mapLng };
}

function toGoogleRating(row: ShopSettingsRow): ShopSettings['googleRating'] {
  return row.googleRatingTenths === null || row.googleReviewCount === null
    ? null
    : { stars: row.googleRatingTenths / RATING_TENTHS, reviewCount: row.googleReviewCount };
}

/** Damaged themes already reported (by key and field path), so a bad value is logged once, not on every read. */
const warnedThemeIssues = new Set<string>();

/**
 * The stored themes, each read on its own: a missing or damaged one reads as its own default, so one
 * bad key never switches back on a theme the owner turned off.
 */
export function toThemes(stored: Prisma.JsonValue): ThemeSettings {
  if (stored === null || typeof stored !== 'object' || Array.isArray(stored)) {
    return DEFAULT_THEME_SETTINGS;
  }
  const read = <K extends keyof ThemeSettings>(key: K): ThemeSettings[K] => {
    const parsed = themeSettingsSchema.shape[key].safeParse(stored[key]);
    if (parsed.success) return parsed.data as ThemeSettings[K];
    for (const issue of parsed.error.issues) {
      const path = [key, ...issue.path].join('.');
      if (warnedThemeIssues.has(path)) continue;
      warnedThemeIssues.add(path);
      new Logger('SettingsService').warn(
        `Stored theme setting ${path} is invalid; using its default.`,
      );
    }
    return DEFAULT_THEME_SETTINGS[key];
  };
  return {
    TET: read('TET'),
    FIREWORKS: read('FIREWORKS'),
    MID_AUTUMN: read('MID_AUTUMN'),
    CHRISTMAS: read('CHRISTMAS'),
  };
}

/** The ids are written only through the validated request schema, so they are read as stored. */
function toMeasurement(row: ShopSettingsRow): MeasurementSettings {
  return {
    ga4Id: row.ga4Id,
    adsId: row.adsId,
    adsChatLabel: row.adsChatLabel,
    adsCallLabel: row.adsCallLabel,
    naverVerification: row.naverVerification,
  };
}

export function toShopSettings(row: ShopSettingsRow): ShopSettings {
  return {
    shopName: row.shopName,
    shortName: row.shortName,
    phone: row.phone,
    address: row.address,
    email: row.email,
    // Written only through the validated request schema; parsing again keeps the type honest.
    openingHours: openingHoursSchema.nullable().parse(row.openingHours),
    mapPoint: toMapPoint(row),
    delivery: {
      freeDistanceMeters: row.deliveryFreeMeters,
      feePerKmVnd: row.deliveryFeePerKmVnd,
    },
    chatChannels: toChatChannels(row.chatChannels),
    secondApps: resolveSecondApps(row.secondApps),
    googleReviewUrl: row.googleReviewUrl,
    googleRating: toGoogleRating(row),
    themes: toThemes(row.siteThemes),
    measurement: toMeasurement(row),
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
    return this.save(actorId, {
      shopName: input.shopName,
      shortName: input.shortName,
      phone: input.phone,
      address: input.address,
      email: input.email,
      openingHours: input.openingHours ?? Prisma.DbNull,
      mapLat: input.mapPoint?.lat ?? null,
      mapLng: input.mapPoint?.lng ?? null,
      deliveryFreeMeters: input.delivery.freeDistanceMeters,
      deliveryFeePerKmVnd: input.delivery.feePerKmVnd,
    });
  }

  /** The chat section (ADM-SET05): handles come normalised from the request schema. */
  updateChat(actorId: string, input: UpdateChatSettingsRequest): Promise<ShopSettings> {
    return this.save(actorId, {
      chatChannels: input.chatChannels,
      secondApps: input.secondApps,
      googleReviewUrl: input.googleReviewUrl,
      googleRatingTenths: input.googleRating
        ? Math.round(input.googleRating.stars * RATING_TENTHS)
        : null,
      googleReviewCount: input.googleRating?.reviewCount ?? null,
    });
  }

  /** The holiday themes (ADM-SET06). */
  updateThemes(actorId: string, input: UpdateThemeSettingsRequest): Promise<ShopSettings> {
    return this.save(actorId, { siteThemes: input }, 'SETTINGS_THEMES_UPDATED');
  }

  /** The measurement ids and the Naver code (ADM-SET07). */
  updateMeasurement(
    actorId: string,
    input: UpdateMeasurementSettingsRequest,
  ): Promise<ShopSettings> {
    return this.save(
      actorId,
      {
        ga4Id: input.ga4Id,
        adsId: input.adsId,
        adsChatLabel: input.adsChatLabel,
        adsCallLabel: input.adsCallLabel,
        naverVerification: input.naverVerification,
      },
      'SETTINGS_MEASUREMENT_UPDATED',
    );
  }

  private save(
    actorId: string,
    data: Prisma.ShopSettingsUpdateInput,
    action: AuditAction = 'SETTINGS_UPDATED',
  ): Promise<ShopSettings> {
    return this.prisma.$transaction(async (tx) => {
      const before = toShopSettings(await ensureRow(tx));
      const row = await tx.shopSettings.update({ where: { id: SHOP_SETTINGS_ID }, data });
      const after = toShopSettings(row);
      await this.audit.record(tx, {
        actorId,
        action,
        entityType: 'ShopSettings',
        entityId: String(SHOP_SETTINGS_ID),
        before,
        after,
      });
      return after;
    });
  }
}
