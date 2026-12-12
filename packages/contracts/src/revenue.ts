import { z } from 'zod';
import {
  ADJUSTMENT_KINDS,
  LEDGER_METHODS,
  PAYMENT_CATEGORIES,
  type LedgerMethod,
  type PaymentCategory,
  type RentalSegment,
} from './contracts.js';
import { calendarDateSchema, timestampSchema } from './dates.js';
import { entityIdSchema, personRefSchema } from './ids.js';
import { REVENUE_GRANULARITIES, bucketOf, type RevenueGranularity } from './shop-time.js';

/** Most days one export covers: a year, leap day included. */
export const REVENUE_EXPORT_MAX_DAYS = 366;
const MS_PER_DAY = 86_400_000;

/** The bike of a rental the guest had at an instant: before pick-up the first, after the last. */
export function vehicleAt(segments: readonly RentalSegment[], at: Date): string {
  const [first] = segments;
  const last = segments.at(-1);
  if (first === undefined || last === undefined) {
    throw new RangeError('A rental has at least one segment.');
  }
  const time = at.getTime();
  const during = segments.find(
    (segment) => Date.parse(segment.from) <= time && time < Date.parse(segment.until),
  );
  if (during !== undefined) return during.vehicleId;
  return time < Date.parse(first.from) ? first.vehicleId : last.vehicleId;
}

/** One payment as revenue counts it. */
export interface RevenuePayment {
  amountVnd: number;
  category: PaymentCategory;
  method: LedgerMethod;
  receivedAt: Date;
  receivedById: string;
  vehicleId: string;
}

export interface RevenueBucket {
  period: string;
  totalVnd: number;
  byCategory: Record<PaymentCategory, number>;
  byMethod: Record<LedgerMethod, number>;
}

export interface RevenueTotals {
  totalVnd: number;
  buckets: RevenueBucket[];
  byVehicle: { vehicleId: string; totalVnd: number }[];
  byStaff: { userId: string; totalVnd: number }[];
}

function zeros<K extends string>(keys: readonly K[]): Record<K, number> {
  const record = {} as Record<K, number>;
  for (const key of keys) record[key] = 0;
  return record;
}

const emptyBucket = (period: string): RevenueBucket => ({
  period,
  totalVnd: 0,
  byCategory: zeros(PAYMENT_CATEGORIES),
  byMethod: zeros(LEDGER_METHODS),
});

function ranked<K extends string>(totals: Map<string, number>, key: K) {
  return [...totals]
    .sort(([idA, a], [idB, b]) => b - a || idA.localeCompare(idB))
    .map(([id, totalVnd]) => ({ [key]: id, totalVnd }) as Record<K, string> & { totalVnd: number });
}

/**
 * Revenue is every payment by when it was taken: cash, transfer and the deposit kept, less what
 * was given back (§6.3.2). Every bucket asked for is present, at zero when nothing was taken.
 */
export function summarizeRevenue(
  payments: readonly RevenuePayment[],
  granularity: RevenueGranularity,
  buckets: readonly string[],
): RevenueTotals {
  const byBucket = new Map(buckets.map((period) => [period, emptyBucket(period)]));
  const byVehicle = new Map<string, number>();
  const byStaff = new Map<string, number>();
  let totalVnd = 0;
  for (const payment of payments) {
    const period = bucketOf(granularity, payment.receivedAt);
    const bucket = byBucket.get(period) ?? emptyBucket(period);
    bucket.totalVnd += payment.amountVnd;
    bucket.byCategory[payment.category] += payment.amountVnd;
    bucket.byMethod[payment.method] += payment.amountVnd;
    byBucket.set(period, bucket);
    byVehicle.set(payment.vehicleId, (byVehicle.get(payment.vehicleId) ?? 0) + payment.amountVnd);
    byStaff.set(payment.receivedById, (byStaff.get(payment.receivedById) ?? 0) + payment.amountVnd);
    totalVnd += payment.amountVnd;
  }
  return {
    totalVnd,
    buckets: [...byBucket.values()].sort((a, b) => a.period.localeCompare(b.period)),
    byVehicle: ranked(byVehicle, 'vehicleId'),
    byStaff: ranked(byStaff, 'userId'),
  };
}

const MONTH_PERIOD = /^\d{4}-(0[1-9]|1[0-2])$/;
const YEAR_PERIOD = /^\d{4}$/;

export const revenueGranularitySchema = z.enum(REVENUE_GRANULARITIES);

export const revenueQuerySchema = z
  .object({ granularity: revenueGranularitySchema, period: z.string().optional() })
  .superRefine((query, ctx) => {
    const shape = { DAY: MONTH_PERIOD, MONTH: YEAR_PERIOD, YEAR: null }[query.granularity];
    const fits = shape === null ? query.period === undefined : shape.test(query.period ?? '');
    if (!fits) ctx.addIssue({ code: 'custom', path: ['period'], params: { key: 'periodShape' } });
  });
export type RevenueQuery = z.infer<typeof revenueQuerySchema>;

/** Shop days from and to, both included, for the lists behind the CSV export. */
export const revenueRangeQuerySchema = z
  .object({
    from: calendarDateSchema,
    to: calendarDateSchema,
    /** Who took the payment, or made the adjustment. */
    userId: entityIdSchema.optional(),
  })
  .superRefine((query, ctx) => {
    const days = (Date.parse(query.to) - Date.parse(query.from)) / MS_PER_DAY + 1;
    if (days < 1) {
      ctx.addIssue({ code: 'custom', path: ['to'], params: { key: 'rangeBackwards' } });
    } else if (days > REVENUE_EXPORT_MAX_DAYS) {
      ctx.addIssue({ code: 'custom', path: ['to'], params: { key: 'rangeTooLong' } });
    }
  });
export type RevenueRangeQuery = z.infer<typeof revenueRangeQuerySchema>;

const amountsSchema = <K extends string>(keys: readonly [K, ...K[]]) =>
  z.record(z.enum(keys), z.int());

export const revenueBucketSchema = z.object({
  period: z.string(),
  totalVnd: z.int(),
  byCategory: amountsSchema(PAYMENT_CATEGORIES),
  byMethod: amountsSchema(LEDGER_METHODS),
});

export const revenueResponseSchema = z.object({
  granularity: revenueGranularitySchema,
  period: z.string().nullable(),
  totalVnd: z.int(),
  /** The deposit kept apart from revenue: taken, kept for charges, given back. */
  deposits: z.object({ receivedVnd: z.int(), deductedVnd: z.int(), refundedVnd: z.int() }),
  buckets: z.array(revenueBucketSchema),
  byVehicle: z.array(
    z.object({ vehicle: z.object({ id: entityIdSchema, plate: z.string() }), totalVnd: z.int() }),
  ),
  byStaff: z.array(z.object({ user: personRefSchema, totalVnd: z.int() })),
});
export type RevenueResponse = z.infer<typeof revenueResponseSchema>;

const contractRefSchema = z.object({ id: entityIdSchema, paperNumber: z.string() });
const customerRefSchema = z.object({ id: entityIdSchema, fullName: z.string() });

export const revenuePaymentRowSchema = z.object({
  id: entityIdSchema,
  receivedAt: timestampSchema,
  category: z.enum(PAYMENT_CATEGORIES),
  method: z.enum(LEDGER_METHODS),
  amountVnd: z.int(),
  foreignCurrency: z.string().nullable(),
  foreignAmount: z.string().nullable(),
  note: z.string(),
  receivedBy: personRefSchema,
  contract: contractRefSchema,
  customer: customerRefSchema,
  /** The bike the guest had when the money was taken. */
  vehicle: z.object({ id: entityIdSchema, plate: z.string() }),
});
export type RevenuePaymentRow = z.infer<typeof revenuePaymentRowSchema>;
export const revenuePaymentListSchema = z.object({ data: z.array(revenuePaymentRowSchema) });
export type RevenuePaymentList = z.infer<typeof revenuePaymentListSchema>;

/** A discount or surcharge line, or money given back (a negative payment). */
export const ADJUSTMENT_ROW_KINDS = [...ADJUSTMENT_KINDS, 'GIVE_BACK'] as const;
export type AdjustmentRowKind = (typeof ADJUSTMENT_ROW_KINDS)[number];

export const adjustmentRowSchema = z.object({
  id: entityIdSchema,
  kind: z.enum(ADJUSTMENT_ROW_KINDS),
  /** The line adjusted, or the category given back: adjustment lines are payment categories. */
  line: z.enum(PAYMENT_CATEGORIES),
  /** Always positive; `kind` says which way. */
  amountVnd: z.int().min(0),
  reason: z.string(),
  at: timestampSchema,
  by: personRefSchema,
  contract: contractRefSchema,
  customer: customerRefSchema,
});
export type AdjustmentRow = z.infer<typeof adjustmentRowSchema>;
export const adjustmentListSchema = z.object({ data: z.array(adjustmentRowSchema) });
export type AdjustmentList = z.infer<typeof adjustmentListSchema>;
