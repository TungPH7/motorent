import { z } from 'zod';
import { timestampSchema } from './dates.js';
import { MAX_DELIVERY_METERS } from './delivery-fee.js';
import { technicalStatusSchema } from './fleet.js';
import { entityIdSchema } from './ids.js';
import { MAX_RENTAL_DAYS, MINUTES_PER_DAY } from './pricing.js';

/** A hold (spec §6.3.1): staff keep a bike for a guest; plan 4 turns it into a contract. */
export const HOLD_STATUSES = ['HELD', 'CONVERTED', 'CANCELLED'] as const;
export type HoldStatus = (typeof HOLD_STATUSES)[number];
export const holdStatusSchema = z.enum(HOLD_STATUSES);

const MS_PER_MINUTE = 60_000;

/** A stretch of time in epoch milliseconds, half open: it ends just before `end`. */
export interface TimeInterval {
  start: number;
  end: number;
}

/** Whether two stretches share a moment; a return at 10:00 and a pick-up at 10:00 do not. */
export function intervalsOverlap(a: TimeInterval, b: TimeInterval): boolean {
  return a.start < b.end && b.start < a.end;
}

/** A held bike whose pick-up has passed: marked for staff, never cancelled on its own (§8). */
export function holdIsOverdue(hold: { status: HoldStatus; pickupAt: string }, now: Date): boolean {
  return hold.status === 'HELD' && Date.parse(hold.pickupAt) < now.getTime();
}

/** Whole minutes from pick-up to return, rounded up, as `rentalPrice` takes them. */
export function holdDurationMinutes(pickupAt: string, returnAt: string): number {
  return Math.ceil((Date.parse(returnAt) - Date.parse(pickupAt)) / MS_PER_MINUTE);
}

/** A return after the pick-up, at most a year later: shared by holds and contracts. */
export function checkTimes(
  times: { pickupAt: string; returnAt: string },
  ctx: z.RefinementCtx,
): void {
  const issue = (key: string) =>
    ctx.addIssue({ code: 'custom', path: ['returnAt'], params: { key } });
  if (Date.parse(times.returnAt) <= Date.parse(times.pickupAt)) {
    issue('returnBeforePickup');
    return;
  }
  if (holdDurationMinutes(times.pickupAt, times.returnAt) > MAX_RENTAL_DAYS * MINUTES_PER_DAY) {
    issue('holdTooLong');
  }
}

/** Where a bike is delivered and how far it is, as staff enter it on a hold or a contract. */
export const deliveryInputSchema = z.strictObject({
  address: z.string().trim().min(1).max(200),
  /** What the fee is charged on: the service's distance, or what staff typed over it. */
  distanceMeters: z.int().min(0).max(MAX_DELIVERY_METERS),
  /** The distance service's answer for this address, when staff asked for one. */
  estimateId: entityIdSchema.nullable(),
});
export type DeliveryInput = z.infer<typeof deliveryInputSchema>;
export const holdDeliveryInputSchema = deliveryInputSchema;
export type HoldDeliveryInput = DeliveryInput;

export const holdInputSchema = z
  .strictObject({
    vehicleId: entityIdSchema,
    customerId: entityIdSchema,
    pickupAt: timestampSchema,
    returnAt: timestampSchema,
    delivery: deliveryInputSchema.nullable(),
    note: z.string().trim().max(500),
    /** Staff saw the schedule warning and keep the bike anyway. */
    acknowledgeConflicts: z.boolean(),
  })
  .superRefine(checkTimes);
export const createHoldRequestSchema = holdInputSchema;
export type CreateHoldRequest = z.infer<typeof createHoldRequestSchema>;
/** A full replacement: the form always sends every field. */
export const updateHoldRequestSchema = holdInputSchema;
export type UpdateHoldRequest = z.infer<typeof updateHoldRequestSchema>;

export const cancelHoldRequestSchema = z.strictObject({ reason: z.string().trim().max(200) });
export type CancelHoldRequest = z.infer<typeof cancelHoldRequestSchema>;

export const holdCheckRequestSchema = z
  .strictObject({
    vehicleId: entityIdSchema,
    pickupAt: timestampSchema,
    returnAt: timestampSchema,
    /** The hold being edited, which never clashes with itself. */
    holdId: entityIdSchema.nullable(),
    /** The contract being extended or swapped, which never clashes with itself. */
    contractId: entityIdSchema.nullable().default(null),
  })
  .superRefine(checkTimes);
export type HoldCheckRequest = z.input<typeof holdCheckRequestSchema>;
export type ParsedHoldCheckRequest = z.output<typeof holdCheckRequestSchema>;

/**
 * Why a bike may not be free: another hold or a rental over the same time, or the bike is in
 * maintenance.
 */
export const scheduleConflictSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('HOLD'),
    holdId: entityIdSchema,
    customerName: z.string(),
    pickupAt: timestampSchema,
    returnAt: timestampSchema,
  }),
  z.object({
    kind: z.literal('CONTRACT'),
    contractId: entityIdSchema,
    customerName: z.string(),
    pickupAt: timestampSchema,
    returnAt: timestampSchema,
  }),
  z.object({ kind: z.literal('MAINTENANCE') }),
]);
export type ScheduleConflict = z.infer<typeof scheduleConflictSchema>;

export const holdCheckResponseSchema = z.object({ conflicts: z.array(scheduleConflictSchema) });
export type HoldCheckResponse = z.infer<typeof holdCheckResponseSchema>;

/** A delivery as a hold or a contract keeps it. */
export const deliverySchema = z.object({
  address: z.string(),
  distanceMeters: z.int(),
  /** The service's distance; differs from `distanceMeters` when staff typed over it. */
  routedDistanceMeters: z.int().nullable(),
  /** The estimate cited; an edit sends it back to keep the service's distance. */
  estimateId: entityIdSchema.nullable(),
});
export type Delivery = z.infer<typeof deliverySchema>;

export const holdSchema = z.object({
  id: entityIdSchema,
  status: holdStatusSchema,
  vehicle: z.object({
    id: entityIdSchema,
    plate: z.string(),
    bikeModelId: entityIdSchema,
    bikeModelName: z.string(),
    technicalStatus: technicalStatusSchema,
  }),
  customer: z.object({
    id: entityIdSchema,
    fullName: z.string(),
    phone: z.string(),
    phoneHasWhatsApp: z.boolean(),
  }),
  pickupAt: timestampSchema,
  returnAt: timestampSchema,
  delivery: deliverySchema.nullable(),
  note: z.string(),
  cancelReason: z.string().nullable(),
  /** The contract the hold became, once it did. */
  contractId: entityIdSchema.nullable(),
  overdue: z.boolean(),
  createdBy: z.object({ id: entityIdSchema, displayName: z.string() }),
  createdAt: timestampSchema,
  updatedAt: timestampSchema,
});
export type Hold = z.infer<typeof holdSchema>;

export const holdListQuerySchema = z.object({
  status: holdStatusSchema.default('HELD'),
  customerId: entityIdSchema.optional(),
});
export type HoldListQuery = z.infer<typeof holdListQuerySchema>;

export const holdListResponseSchema = z.object({ data: z.array(holdSchema) });
export type HoldListResponse = z.infer<typeof holdListResponseSchema>;
