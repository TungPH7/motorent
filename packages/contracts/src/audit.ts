import { z } from 'zod';
import { calendarDateSchema, timestampSchema } from './dates.js';
import { entityIdSchema, personRefSchema } from './ids.js';

/** What an audit log row records. Later plans append to both lists. */
export const AUDIT_ACTIONS = [
  'USER_CREATED',
  'USER_UPDATED',
  'USER_PASSWORD_RESET',
  'LOCATION_CREATED',
  'LOCATION_UPDATED',
  'BIKE_MODEL_CREATED',
  'BIKE_MODEL_UPDATED',
  'VEHICLE_CREATED',
  'VEHICLE_UPDATED',
  'VEHICLE_STATUS_CHANGED',
  'FEE_ITEM_CREATED',
  'FEE_ITEM_UPDATED',
  'SETTINGS_UPDATED',
  'SETTINGS_THEMES_UPDATED',
  'SETTINGS_MEASUREMENT_UPDATED',
  'CUSTOMER_CREATED',
  'CUSTOMER_UPDATED',
  'DRIVER_CREATED',
  'DRIVER_UPDATED',
  'HOLD_CREATED',
  'HOLD_UPDATED',
  'HOLD_CANCELLED',
  'HOLD_CONVERTED',
  'CONTRACT_CREATED',
  'CONTRACT_UPDATED',
  'PAYMENT_RECORDED',
  'PHOTO_UPLOADED',
  'PHOTO_VIEWED',
  'PHOTO_HIDDEN',
  'PHOTO_DEPTH_SET',
  'PHOTO_COLOR_SET',
  'CONTRACT_EXTENDED',
  'VEHICLE_SWAPPED',
  'CONTRACT_RETURNED',
  'CASH_CLOSING_SUBMITTED',
  'CASH_CLOSING_CONFIRMED',
  'CONTRACT_BOOK_CREATED',
  'PAPER_NUMBER_VOIDED',
  'ALERT_ACKNOWLEDGED',
  'ARTICLE_CREATED',
  'ARTICLE_DRAFT_SAVED',
  'ARTICLE_PUBLISHED',
  'ARTICLE_UNPUBLISHED',
  'ARTICLE_RESTORED',
  'ARTICLE_STALE_DISMISSED',
  'ARTICLE_GUIDE_SET',
  'API_TOKEN_CREATED',
  'API_TOKEN_REVOKED',
] as const;

export type AuditAction = (typeof AUDIT_ACTIONS)[number];

export const AUDIT_ENTITY_TYPES = [
  'User',
  'Location',
  'BikeModel',
  'Vehicle',
  'FeeItem',
  'ShopSettings',
  'Customer',
  'Driver',
  'Hold',
  'Contract',
  'Payment',
  'Photo',
  'ContractExtension',
  'VehicleSwap',
  'ContractReturn',
  'CashClosing',
  'ContractBook',
  'AlertAcknowledgement',
  'Article',
  'ApiToken',
] as const;

export type AuditEntityType = (typeof AUDIT_ENTITY_TYPES)[number];

/** Rows of the log one page shows, newest first. */
export const AUDIT_PAGE_SIZE = 50;
const AUDIT_CURSOR_MAX_LENGTH = 200;

export const auditLogQuerySchema = z
  .object({
    actorId: entityIdSchema.optional(),
    entityType: z.enum(AUDIT_ENTITY_TYPES).optional(),
    entityId: entityIdSchema.optional(),
    action: z.enum(AUDIT_ACTIONS).optional(),
    /** Shop days, both included. */
    from: calendarDateSchema.optional(),
    to: calendarDateSchema.optional(),
    /** The page's cursor: rows older than the last one of the previous page. */
    before: z.string().min(1).max(AUDIT_CURSOR_MAX_LENGTH).optional(),
  })
  .refine((query) => query.from === undefined || query.to === undefined || query.to >= query.from, {
    path: ['to'],
    params: { key: 'rangeBackwards' },
  });
export type AuditLogQuery = z.infer<typeof auditLogQuerySchema>;

export const auditLogEntrySchema = z.object({
  id: entityIdSchema,
  action: z.enum(AUDIT_ACTIONS),
  entityType: z.enum(AUDIT_ENTITY_TYPES),
  entityId: entityIdSchema,
  /** A readable name for the record (paper number, guest, plate, user), when there is one. */
  label: z.string().nullable(),
  actor: personRefSchema,
  before: z.unknown(),
  after: z.unknown(),
  createdAt: timestampSchema,
});
export type AuditLogEntry = z.infer<typeof auditLogEntrySchema>;

export const auditLogPageSchema = z.object({
  data: z.array(auditLogEntrySchema),
  nextCursor: z.string().nullable(),
});
export type AuditLogPage = z.infer<typeof auditLogPageSchema>;
