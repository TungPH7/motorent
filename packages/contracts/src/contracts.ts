import { z } from 'zod';
import { documentTypeSchema } from './customers.js';
import { timestampSchema } from './dates.js';
import { LICENSE_CLASSES, SPEC_LIMITS, licenseClassSchema, type LicenseClass } from './fleet.js';
import { checkTimes, deliveryInputSchema, deliverySchema } from './holds.js';
import { entityIdSchema } from './ids.js';
import { roundToThousand, vndSchema } from './money.js';
import { photoKindSchema } from './photos.js';
import { MINUTES_PER_DAY } from './pricing.js';

/** A contract under way. Plan 5 adds the return. */
export const CONTRACT_STATUSES = ['ACTIVE'] as const;
export type ContractStatus = (typeof CONTRACT_STATUSES)[number];
export const contractStatusSchema = z.enum(CONTRACT_STATUSES);

/** Cash at the counter, or a transfer to the owner's account that staff only record (§6.3.2). */
export const PAYMENT_METHODS = ['CASH', 'TRANSFER'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];
export const paymentMethodSchema = z.enum(PAYMENT_METHODS);

/** What a payment is for. Plan 5 adds late fees, damage and refunds. */
export const PAYMENT_CATEGORIES = ['RENT', 'DELIVERY'] as const;
export type PaymentCategory = (typeof PAYMENT_CATEGORIES)[number];
export const paymentCategorySchema = z.enum(PAYMENT_CATEGORIES);

/** The paper below the listed price is a discount, above it a surcharge (§6.3.2). */
export const ADJUSTMENT_KINDS = ['DISCOUNT', 'SURCHARGE'] as const;
export type AdjustmentKind = (typeof ADJUSTMENT_KINDS)[number];
export const ADJUSTMENT_LINES = ['RENT', 'DELIVERY'] as const;
export type AdjustmentLine = (typeof ADJUSTMENT_LINES)[number];

/** What secures a rental; one kind for now (§6.3.1). */
export const GUARANTEE_TYPES = ['DOCUMENT_PHOTO_AND_DEPOSIT'] as const;
export type GuaranteeType = (typeof GUARANTEE_TYPES)[number];

export const MAX_DRIVERS_PER_CONTRACT = 3;
export const MAX_ITEMS_GIVEN = 4;
export const PAPER_NUMBER_MAX_LENGTH = 20;
export const FUEL_PERCENT_MAX = 100;

/** Letters and digits only, upper case: "a 0123" and "A-0123" are one paper contract. */
export function paperNumberKey(paperNumber: string): string {
  return paperNumber.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

/** NONE < A1 < A: a rider may ride a model whose licence class is theirs or lower. */
export function licenseCovers(held: LicenseClass, required: LicenseClass): boolean {
  return LICENSE_CLASSES.indexOf(held) >= LICENSE_CLASSES.indexOf(required);
}

/** Rentals of 30 days or more are paid one 30-day period at a time, at its start (§6.3.2). */
export const RENT_PERIOD_DAYS = 30;
const RENT_PERIOD_MINUTES = RENT_PERIOD_DAYS * MINUTES_PER_DAY;

/** The rent taken at pick-up: all of it, or the first 30 days' share of a longer rental. */
export function firstPeriodRentVnd(rentVnd: number, durationMinutes: number): number {
  if (durationMinutes <= RENT_PERIOD_MINUTES) return rentVnd;
  return roundToThousand(rentVnd * RENT_PERIOD_MINUTES, durationMinutes);
}

export interface AmountPair {
  rentVnd: number;
  deliveryFeeVnd: number;
}

export interface PriceAdjustment {
  line: AdjustmentLine;
  kind: AdjustmentKind;
  /** Always positive; `kind` says which way. */
  amountVnd: number;
}

/** One adjustment per line where the paper differs from the listed price. */
export function priceAdjustments(listed: AmountPair, paper: AmountPair): PriceAdjustment[] {
  const lines: [AdjustmentLine, number, number][] = [
    ['RENT', listed.rentVnd, paper.rentVnd],
    ['DELIVERY', listed.deliveryFeeVnd, paper.deliveryFeeVnd],
  ];
  return lines.flatMap(([line, listedVnd, paperVnd]) =>
    paperVnd === listedVnd
      ? []
      : [
          {
            line,
            kind: paperVnd < listedVnd ? 'DISCOUNT' : 'SURCHARGE',
            amountVnd: Math.abs(paperVnd - listedVnd),
          },
        ],
  );
}

/** An active contract past its expected return: the bike is still out (§6.3.4 alerts read this). */
export function contractIsOverdue(
  contract: { status: ContractStatus; returnAt: string },
  now: Date,
): boolean {
  return contract.status === 'ACTIVE' && Date.parse(contract.returnAt) < now.getTime();
}

const CENTS = 100;
/** Floating-point slack when checking that an amount has at most two decimals. */
const CENT_TOLERANCE = 1e-6;
/** Far above any cash a guest carries, even in currencies counted in millions (IDR): a typo. */
const MAX_FOREIGN_AMOUNT = 100_000_000;

/** Foreign cash a guest paid, noted beside the VND amount it was counted as (§6.3.2). */
export const foreignCashSchema = z.strictObject({
  currency: z.string().regex(/^[A-Z]{3}$/),
  amount: z
    .number()
    .positive()
    .max(MAX_FOREIGN_AMOUNT)
    .refine((amount) => Math.abs(amount * CENTS - Math.round(amount * CENTS)) < CENT_TOLERANCE, {
      params: { key: 'foreignAmountCents' },
    }),
});
export type ForeignCash = z.infer<typeof foreignCashSchema>;

const paperNumberSchema = z
  .string()
  .trim()
  .min(1)
  .max(PAPER_NUMBER_MAX_LENGTH)
  .refine((value) => paperNumberKey(value) !== '', { params: { key: 'paperNumberEmpty' } });

const driverIdsSchema = z
  .array(entityIdSchema)
  .min(1)
  .max(MAX_DRIVERS_PER_CONTRACT)
  .refine((ids) => new Set(ids).size === ids.length, { params: { key: 'driversRepeated' } });

const itemsGivenSchema = z.strictObject({
  helmets: z.int().min(0).max(MAX_ITEMS_GIVEN),
  raincoats: z.int().min(0).max(MAX_ITEMS_GIVEN),
  registrationCopy: z.boolean(),
});
export type ItemsGiven = z.infer<typeof itemsGivenSchema>;

const odometerSchema = z.int().min(0).max(SPEC_LIMITS.odometerKm);
const fuelPercentSchema = z.int().min(0).max(FUEL_PERCENT_MAX);
const noteSchema = z.string().trim().max(500);

/** A contract as the paper has it, entered at handover (§6.3.3). */
export const createContractRequestSchema = z
  .strictObject({
    /**
     * Made once by the form: the same request sent again (its answer was lost on a weak network)
     * returns the contract already saved instead of a second one.
     */
    requestId: z.uuid(),
    /** The hold it comes from; that hold becomes "converted". */
    holdId: entityIdSchema.nullable(),
    paperNumber: paperNumberSchema,
    customerId: entityIdSchema,
    driverIds: driverIdsSchema,
    vehicleId: entityIdSchema,
    pickupAt: timestampSchema,
    returnAt: timestampSchema,
    delivery: deliveryInputSchema.nullable(),
    paperRentVnd: vndSchema,
    paperDeliveryFeeVnd: vndSchema,
    /** Required when the paper differs from the listed price; the api checks it. */
    adjustmentReason: z.string().trim().max(200),
    deposit: z.strictObject({ amountVnd: vndSchema, method: paymentMethodSchema }),
    /** Rent taken at pick-up; the paper delivery fee is always taken in full. */
    payment: z.strictObject({
      rentVnd: vndSchema,
      method: paymentMethodSchema,
      foreignCash: foreignCashSchema.nullable(),
    }),
    itemsGiven: itemsGivenSchema,
    pickupOdometerKm: odometerSchema,
    fuelPercent: fuelPercentSchema,
    /** The guest signed the undertaking for a rider without a valid licence. */
    unlicensedAcknowledged: z.boolean(),
    note: noteSchema,
    acknowledgeConflicts: z.boolean(),
  })
  .superRefine(checkTimes);
export type CreateContractRequest = z.infer<typeof createContractRequestSchema>;

/** What staff may correct after saving: nothing that moves the schedule or the money (§6.3.4). */
export const updateContractRequestSchema = z.strictObject({
  paperNumber: paperNumberSchema,
  driverIds: driverIdsSchema,
  itemsGiven: itemsGivenSchema,
  pickupOdometerKm: odometerSchema,
  fuelPercent: fuelPercentSchema,
  note: noteSchema,
  /** The guest signed the undertaking for a rider added here without a valid licence. */
  unlicensedAcknowledged: z.boolean(),
});
export type UpdateContractRequest = z.infer<typeof updateContractRequestSchema>;

/** A later payment, such as the next 30-day period of a long rental. */
export const recordPaymentRequestSchema = z.strictObject({
  category: z.literal('RENT'),
  amountVnd: vndSchema.min(1),
  method: paymentMethodSchema,
  foreignCash: foreignCashSchema.nullable(),
  note: noteSchema,
});
export type RecordPaymentRequest = z.infer<typeof recordPaymentRequestSchema>;

const personRefSchema = z.object({ id: entityIdSchema, displayName: z.string() });

export const paymentSchema = z.object({
  id: entityIdSchema,
  category: paymentCategorySchema,
  amountVnd: z.int(),
  method: paymentMethodSchema,
  foreignCash: foreignCashSchema.nullable(),
  note: z.string(),
  receivedAt: timestampSchema,
  receivedBy: personRefSchema,
});
export type Payment = z.infer<typeof paymentSchema>;

export const contractSchema = z.object({
  id: entityIdSchema,
  paperNumber: z.string(),
  status: contractStatusSchema,
  location: z.object({ id: entityIdSchema, name: z.string() }),
  customer: z.object({
    id: entityIdSchema,
    fullName: z.string(),
    phone: z.string(),
    documentType: documentTypeSchema.nullable(),
    documentNumber: z.string().nullable(),
  }),
  drivers: z.array(
    z.object({ id: entityIdSchema, fullName: z.string(), licenseClass: licenseClassSchema }),
  ),
  vehicle: z.object({
    id: entityIdSchema,
    plate: z.string(),
    bikeModelId: entityIdSchema,
    bikeModelName: z.string(),
    licenseClass: licenseClassSchema,
  }),
  pickupAt: timestampSchema,
  returnAt: timestampSchema,
  delivery: deliverySchema.nullable(),
  listedRentVnd: z.int(),
  listedDeliveryFeeVnd: z.int(),
  paperRentVnd: z.int(),
  paperDeliveryFeeVnd: z.int(),
  adjustments: z.array(
    z.object({
      line: z.enum(ADJUSTMENT_LINES),
      kind: z.enum(ADJUSTMENT_KINDS),
      amountVnd: z.int(),
      reason: z.string(),
    }),
  ),
  deposit: z.object({ amountVnd: z.int(), method: paymentMethodSchema }),
  payments: z.array(paymentSchema),
  itemsGiven: itemsGivenSchema,
  pickupOdometerKm: z.int(),
  fuelPercent: z.int(),
  unlicensedDriver: z.boolean(),
  guarantee: z.enum(GUARANTEE_TYPES),
  holdId: entityIdSchema.nullable(),
  note: z.string(),
  /** Required photos not on the server yet; empty once the contract is complete. */
  missingPhotoKinds: z.array(photoKindSchema),
  /** Past its return time and not returned. */
  overdue: z.boolean(),
  createdBy: personRefSchema,
  createdAt: timestampSchema,
  updatedAt: timestampSchema,
});
export type Contract = z.infer<typeof contractSchema>;

export const contractListQuerySchema = z.object({
  status: contractStatusSchema.default('ACTIVE'),
  customerId: entityIdSchema.optional(),
});
export type ContractListQuery = z.infer<typeof contractListQuerySchema>;

export const contractListResponseSchema = z.object({ data: z.array(contractSchema) });
export type ContractListResponse = z.infer<typeof contractListResponseSchema>;
