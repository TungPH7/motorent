import { z } from 'zod';
import { countryCodeSchema } from './countries.js';
import { documentTypeSchema } from './customers.js';
import { calendarDateSchema, timestampSchema } from './dates.js';
import {
  LICENSE_CLASSES,
  SPEC_LIMITS,
  licenseClassSchema,
  vehicleTypeSchema,
  type LicenseClass,
} from './fleet.js';
import { checkTimes, deliveryInputSchema, deliverySchema, holdDurationMinutes } from './holds.js';
import { entityIdSchema, personRefSchema } from './ids.js';
import { MAX_VND, vndSchema } from './money.js';
import { photoKindSchema } from './photos.js';
import { MINUTES_PER_DAY, rentalPrice, type RatePlan } from './pricing.js';
import { roundToThousand } from './rounding.js';

/** A rental under way, or one whose bike is back (its return record saved). */
export const CONTRACT_STATUSES = ['ACTIVE', 'RETURNED'] as const;
export type ContractStatus = (typeof CONTRACT_STATUSES)[number];
export const contractStatusSchema = z.enum(CONTRACT_STATUSES);

/** Cash at the counter, or a transfer to the owner's account that staff only record (§6.3.2). */
export const PAYMENT_METHODS = ['CASH', 'TRANSFER'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];
export const paymentMethodSchema = z.enum(PAYMENT_METHODS);

/** What a payment is for (§6.3.1); a refund is a negative payment with its reason. */
export const PAYMENT_CATEGORIES = ['RENT', 'DELIVERY', 'LATE_FEE', 'PICKUP', 'DAMAGE'] as const;
export type PaymentCategory = (typeof PAYMENT_CATEGORIES)[number];
export const paymentCategorySchema = z.enum(PAYMENT_CATEGORIES);

/** How a payment came in: as staff take money, or taken from the guest's deposit at the return. */
export const LEDGER_METHODS = ['CASH', 'TRANSFER', 'DEPOSIT'] as const;
export type LedgerMethod = (typeof LEDGER_METHODS)[number];

/** The deposit is kept apart from revenue: taken, partly kept for charges, given back (§6.3.1). */
export const DEPOSIT_MOVEMENT_KINDS = ['RECEIVED', 'DEDUCTED', 'REFUNDED'] as const;
export type DepositMovementKind = (typeof DEPOSIT_MOVEMENT_KINDS)[number];

/** The paper below the listed price is a discount, above it a surcharge (§6.3.2). */
export const ADJUSTMENT_KINDS = ['DISCOUNT', 'SURCHARGE'] as const;
export type AdjustmentKind = (typeof ADJUSTMENT_KINDS)[number];
export const ADJUSTMENT_LINES = ['RENT', 'DELIVERY', 'LATE_FEE', 'PICKUP'] as const;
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

/**
 * The rent due `elapsedMinutes` after pick-up (§6.3.2): the share of every 30-day period that has
 * started, rounded to 1,000 đ; once the last period has started, all of it.
 */
export function rentDueVnd(
  paperRentVnd: number,
  durationMinutes: number,
  elapsedMinutes: number,
): number {
  const started = Math.floor(Math.max(0, elapsedMinutes) / RENT_PERIOD_MINUTES) + 1;
  const covered = Math.min(durationMinutes, started * RENT_PERIOD_MINUTES);
  if (covered >= durationMinutes) return paperRentVnd;
  return roundToThousand(paperRentVnd * covered, durationMinutes);
}

/** The rent taken at pick-up: all of it, or the first 30 days' share of a longer rental. */
export function firstPeriodRentVnd(rentVnd: number, durationMinutes: number): number {
  return rentDueVnd(rentVnd, durationMinutes, 0);
}

/**
 * The listed price of an extension (§6.3.2): the whole rental priced again to its new return, less
 * what was listed before. The price cap makes a longer rental never cheaper, so it is never below 0.
 */
export function extensionQuote(
  plan: RatePlan,
  input: { pickupAt: string; newReturnAt: string; listedRentVnd: number },
): { listedRentVnd: number; listedExtraVnd: number } {
  const listedRentVnd = rentalPrice(
    plan,
    holdDurationMinutes(input.pickupAt, input.newReturnAt),
  ).totalVnd;
  return { listedRentVnd, listedExtraVnd: Math.max(0, listedRentVnd - input.listedRentVnd) };
}

/** A bike swap as the schedule sees it. */
export interface SwapPoint {
  swappedAt: string;
  fromVehicleId: string;
  toVehicleId: string;
}

/** The time one bike of a rental is out with the guest. */
export interface RentalSegment {
  vehicleId: string;
  from: string;
  until: string;
}

const isoOf = (time: string | Date): string => new Date(time).toISOString();

/**
 * The bikes a rental keeps busy, one segment each: a swap ends the old bike's segment and starts the
 * new one's. The last runs to the real return, or while the bike is not back, to its expected
 * return or now, whichever is later.
 */
export function contractSegments(
  contract: {
    pickupAt: string;
    returnAt: string;
    returnedAt: string | null;
    vehicleId: string;
    swaps: readonly SwapPoint[];
  },
  now: Date,
): RentalSegment[] {
  const swaps = [...contract.swaps].sort(
    (a, b) => Date.parse(a.swappedAt) - Date.parse(b.swappedAt),
  );
  const end =
    contract.returnedAt ?? new Date(Math.max(Date.parse(contract.returnAt), now.getTime()));
  const segments: RentalSegment[] = [];
  let from = contract.pickupAt;
  let vehicleId = swaps[0]?.fromVehicleId ?? contract.vehicleId;
  for (const swap of swaps) {
    segments.push({ vehicleId, from: isoOf(from), until: isoOf(swap.swappedAt) });
    from = swap.swappedAt;
    vehicleId = swap.toVehicleId;
  }
  segments.push({ vehicleId, from: isoOf(from), until: isoOf(end) });
  return segments;
}

/** What a return may charge, in the order the deposit pays for it. */
export const RETURN_CHARGE_CATEGORIES = ['RENT', 'LATE_FEE', 'PICKUP', 'DAMAGE'] as const;
export type ReturnChargeCategory = (typeof RETURN_CHARGE_CATEGORIES)[number];

export interface ReturnCharge {
  category: ReturnChargeCategory;
  /** Above 0. */
  amountVnd: number;
  note: string;
}

export interface Settlement<C extends ReturnCharge = ReturnCharge> {
  /** Charges, or their parts, taken from the deposit. */
  deducted: C[];
  /** What the deposit did not cover: the guest pays it now. */
  paid: C[];
  deductedVnd: number;
  depositRefundVnd: number;
  guestPaysVnd: number;
  /** The deposit left over and any rent refunded. */
  guestGetsBackVnd: number;
}

const sumOf = (charges: readonly ReturnCharge[]) =>
  charges.reduce((total, charge) => total + charge.amountVnd, 0);

/**
 * Settles a return: the charges come out of the deposit first, in their order; what it does not
 * cover the guest pays; the rest of the deposit, and any rent refund, goes back to the guest.
 */
export function settleReturn<C extends ReturnCharge>(input: {
  charges: readonly C[];
  rentRefundVnd: number;
  depositHeldVnd: number;
}): Settlement<C> {
  let left = Math.max(0, input.depositHeldVnd);
  const deducted: C[] = [];
  const paid: C[] = [];
  for (const charge of input.charges) {
    const fromDeposit = Math.min(left, charge.amountVnd);
    if (fromDeposit > 0) deducted.push({ ...charge, amountVnd: fromDeposit });
    if (charge.amountVnd > fromDeposit) {
      paid.push({ ...charge, amountVnd: charge.amountVnd - fromDeposit });
    }
    left -= fromDeposit;
  }
  return {
    deducted,
    paid,
    deductedVnd: sumOf(deducted),
    depositRefundVnd: left,
    guestPaysVnd: sumOf(paid),
    guestGetsBackVnd: left + input.rentRefundVnd,
  };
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
  return [
    ...lineAdjustment('RENT', listed.rentVnd, paper.rentVnd),
    ...lineAdjustment('DELIVERY', listed.deliveryFeeVnd, paper.deliveryFeeVnd),
  ];
}

/** One line's paper amount against its listed one: none when equal, else a discount or surcharge. */
export function lineAdjustment(
  line: AdjustmentLine,
  listedVnd: number,
  paperVnd: number,
): PriceAdjustment[] {
  if (paperVnd === listedVnd) return [];
  return [
    {
      line,
      kind: paperVnd < listedVnd ? 'DISCOUNT' : 'SURCHARGE',
      amountVnd: Math.abs(paperVnd - listedVnd),
    },
  ];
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
  /** When the contract the form shows was last changed: a contract changed since is refused. */
  updatedAt: timestampSchema,
  /** The paper amounts, mistyped at handover: the adjustments of the handover follow them. */
  paperRentVnd: vndSchema,
  paperDeliveryFeeVnd: vndSchema,
  adjustmentReason: z.string().trim().max(200),
  deposit: z.strictObject({ amountVnd: vndSchema, method: paymentMethodSchema }),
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

/**
 * A later payment, such as the next 30-day period of a long rental; or money given back or a
 * mistyped payment taken back, as a negative amount whose note is the reason (§6.3.1, §6.3.4).
 */
export const recordPaymentRequestSchema = z
  .strictObject({
    /** Made once per payment dialog: the same request again records nothing new. */
    requestId: z.uuid(),
    category: paymentCategorySchema,
    amountVnd: z
      .int()
      .min(-MAX_VND)
      .max(MAX_VND)
      .refine((amount) => amount !== 0, { params: { key: 'notZero' } }),
    method: paymentMethodSchema,
    foreignCash: foreignCashSchema.nullable(),
    note: noteSchema,
  })
  .superRefine((payment, ctx) => {
    if (payment.amountVnd >= 0) return;
    if (payment.note === '') {
      ctx.addIssue({ code: 'custom', path: ['note'], params: { key: 'reasonRequired' } });
    }
    if (payment.foreignCash !== null) {
      ctx.addIssue({ code: 'custom', path: ['foreignCash'], params: { key: 'foreignOnRefund' } });
    }
  });
export type RecordPaymentRequest = z.infer<typeof recordPaymentRequestSchema>;

/** How far a phone's clock may run ahead of the server's for a time "now" (a swap, a return). */
export const CLOCK_SKEW_MINUTES = 5;
export const MAX_FEE_ITEM_QUANTITY = 10;
export const MAX_RETURN_FEE_LINES = 20;
export const MAX_DAMAGE_LINES = 10;

const reasonSchema = z.string().trim().min(1).max(200);
const adjustmentReasonSchema = z.string().trim().max(200);

/** A later return, written as an addendum to the paper contract (§6.3.1). */
export const extendContractRequestSchema = z.strictObject({
  /** Made once by the form: the same request again returns the contract already extended. */
  requestId: z.uuid(),
  newReturnAt: timestampSchema,
  paperExtraVnd: vndSchema,
  /** Required when the paper extra differs from the listed one; the api checks it. */
  adjustmentReason: adjustmentReasonSchema,
  payment: z.strictObject({
    rentVnd: vndSchema,
    method: paymentMethodSchema,
    foreignCash: foreignCashSchema.nullable(),
  }),
  note: noteSchema,
  acknowledgeConflicts: z.boolean(),
});
export type ExtendContractRequest = z.infer<typeof extendContractRequestSchema>;

/** Another bike for the rest of the rental, the old one taken back (§6.3.1). */
export const swapVehicleRequestSchema = z.strictObject({
  requestId: z.uuid(),
  toVehicleId: entityIdSchema,
  swappedAt: timestampSchema,
  fromOdometerKm: odometerSchema,
  fromFuelPercent: fuelPercentSchema,
  toOdometerKm: odometerSchema,
  toFuelPercent: fuelPercentSchema,
  reason: reasonSchema,
  sendOldToMaintenance: z.boolean(),
  unlicensedAcknowledged: z.boolean(),
  acknowledgeConflicts: z.boolean(),
});
export type SwapVehicleRequest = z.infer<typeof swapVehicleRequestSchema>;

/** The return record as the paper has it (docs/hop-dong/mau-hop-dong.md, part 3). */
export const returnContractRequestSchema = z.strictObject({
  requestId: z.uuid(),
  returnedAt: timestampSchema,
  odometerKm: odometerSchema,
  fuelPercent: fuelPercentSchema,
  itemsBack: itemsGivenSchema,
  condition: z.string().trim().max(500),
  /** The shop fetched the bike from the guest: same rule as a delivery. */
  pickup: deliveryInputSchema.nullable(),
  paperPickupFeeVnd: vndSchema,
  paperLateFeeVnd: vndSchema,
  /** Required when a paper fee differs from the listed one; the api checks it. */
  adjustmentReason: adjustmentReasonSchema,
  feeItems: z
    .array(
      z.strictObject({
        feeItemId: entityIdSchema,
        quantity: z.int().min(1).max(MAX_FEE_ITEM_QUANTITY),
      }),
    )
    .max(MAX_RETURN_FEE_LINES)
    .refine((lines) => new Set(lines.map((line) => line.feeItemId)).size === lines.length, {
      params: { key: 'feeItemsRepeated' },
    }),
  damages: z
    .array(
      z.strictObject({
        description: z.string().trim().min(1).max(120),
        amountVnd: vndSchema.min(1),
      }),
    )
    .max(MAX_DAMAGE_LINES),
  /** Rent given back on an early return, only with the owner's agreement and a reason. */
  rentRefund: z.strictObject({ amountVnd: vndSchema.min(1), reason: reasonSchema }).nullable(),
  /** Cash at the counter, or a transfer the owner makes. */
  depositRefundMethod: paymentMethodSchema,
  /** How the guest pays what the deposit does not cover. */
  payment: z.strictObject({
    method: paymentMethodSchema,
    foreignCash: foreignCashSchema.nullable(),
  }),
  note: noteSchema,
});
export type ReturnContractRequest = z.infer<typeof returnContractRequestSchema>;

export const paymentSchema = z.object({
  id: entityIdSchema,
  category: paymentCategorySchema,
  amountVnd: z.int(),
  method: z.enum(LEDGER_METHODS),
  foreignCash: foreignCashSchema.nullable(),
  note: z.string(),
  receivedAt: timestampSchema,
  receivedBy: personRefSchema,
});
export type Payment = z.infer<typeof paymentSchema>;

const missingKindsSchema = z.array(photoKindSchema);

export const contractExtensionSchema = z.object({
  id: entityIdSchema,
  previousReturnAt: timestampSchema,
  newReturnAt: timestampSchema,
  listedExtraVnd: z.int(),
  paperExtraVnd: z.int(),
  note: z.string(),
  createdBy: personRefSchema,
  createdAt: timestampSchema,
});
export type ContractExtension = z.infer<typeof contractExtensionSchema>;

const plateRefSchema = z.object({ id: entityIdSchema, plate: z.string() });

export const vehicleSwapSchema = z.object({
  id: entityIdSchema,
  fromVehicle: plateRefSchema,
  toVehicle: plateRefSchema,
  swappedAt: timestampSchema,
  fromOdometerKm: z.int(),
  fromFuelPercent: z.int(),
  toOdometerKm: z.int(),
  toFuelPercent: z.int(),
  reason: z.string(),
  createdBy: personRefSchema,
  createdAt: timestampSchema,
  /** Required photos of the bike taken back, and of the bike handed over, not on the server yet. */
  missingOldPhotoKinds: missingKindsSchema,
  missingNewPhotoKinds: missingKindsSchema,
});
export type VehicleSwap = z.infer<typeof vehicleSwapSchema>;

export const contractReturnSchema = z.object({
  returnedAt: timestampSchema,
  odometerKm: z.int(),
  fuelPercent: z.int(),
  itemsBack: itemsGivenSchema,
  condition: z.string(),
  pickup: deliverySchema.nullable(),
  listedLateFeeVnd: z.int(),
  paperLateFeeVnd: z.int(),
  listedPickupFeeVnd: z.int(),
  paperPickupFeeVnd: z.int(),
  depositRefundVnd: z.int(),
  depositRefundMethod: paymentMethodSchema,
  createdBy: personRefSchema,
  createdAt: timestampSchema,
  missingPhotoKinds: missingKindsSchema,
});
export type ContractReturn = z.infer<typeof contractReturnSchema>;

export const contractSchema = z.object({
  id: entityIdSchema,
  paperNumber: z.string(),
  status: contractStatusSchema,
  location: z.object({ id: entityIdSchema, name: z.string() }),
  customer: z.object({
    id: entityIdSchema,
    fullName: z.string(),
    phone: z.string(),
    nationality: countryCodeSchema.nullable(),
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
    /** Electric or not: A2 says "Mức pin" or "Mức xăng". */
    type: vehicleTypeSchema,
  }),
  pickupAt: timestampSchema,
  returnAt: timestampSchema,
  delivery: deliverySchema.nullable(),
  listedRentVnd: z.int(),
  listedDeliveryFeeVnd: z.int(),
  paperRentVnd: z.int(),
  paperDeliveryFeeVnd: z.int(),
  /** The reason given for the handover's adjustments; '' when there are none. */
  adjustmentReason: z.string(),
  /** The model whose prices the rental keeps, even after a bike swap. */
  pricedModelId: entityIdSchema,
  adjustments: z.array(
    z.object({
      line: z.enum(ADJUSTMENT_LINES),
      kind: z.enum(ADJUSTMENT_KINDS),
      amountVnd: z.int(),
      reason: z.string(),
    }),
  ),
  /** Taken at handover; `heldVnd` is what the shop still holds after deductions and refunds. */
  deposit: z.object({ amountVnd: z.int(), method: paymentMethodSchema, heldVnd: z.int() }),
  depositMovements: z.array(
    z.object({
      kind: z.enum(DEPOSIT_MOVEMENT_KINDS),
      amountVnd: z.int(),
      method: paymentMethodSchema,
      at: timestampSchema,
      by: personRefSchema,
    }),
  ),
  payments: z.array(paymentSchema),
  /** Rent payments taken, less any given back. */
  rentPaidVnd: z.int(),
  /** Rent of the periods started by now (or by the return) not paid yet. */
  rentOwingVnd: z.int(),
  /** The odometer when the bike the guest has now was handed over. */
  handoverOdometerKm: z.int(),
  extensions: z.array(contractExtensionSchema),
  swaps: z.array(vehicleSwapSchema),
  return: contractReturnSchema.nullable(),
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
  /** Every required photo of every occasion (handover, return, swaps) is on the server. */
  photosComplete: z.boolean(),
  createdBy: personRefSchema,
  createdAt: timestampSchema,
  updatedAt: timestampSchema,
});
export type Contract = z.infer<typeof contractSchema>;

/** Most contracts a list or a lookup returns, newest pick-up first. */
export const CONTRACT_LIST_LIMIT = 200;
export const CONTRACT_QUERY_MAX_LENGTH = 60;
export const CONTRACT_LIST_STATUSES = [...CONTRACT_STATUSES, 'ALL'] as const;
export type ContractListStatus = (typeof CONTRACT_LIST_STATUSES)[number];

export const contractListQuerySchema = z
  .object({
    status: z.enum(CONTRACT_LIST_STATUSES).default('ACTIVE'),
    customerId: entityIdSchema.optional(),
    /** Who entered it. */
    createdById: entityIdSchema.optional(),
    /** A bike it was on, before or after a swap. */
    vehicleId: entityIdSchema.optional(),
    /** Shop days the rental touches, both included. */
    from: calendarDateSchema.optional(),
    to: calendarDateSchema.optional(),
    /** The guest's name, phone or document, or the paper number. */
    q: z.string().trim().max(CONTRACT_QUERY_MAX_LENGTH).default(''),
  })
  .refine((query) => query.from === undefined || query.to === undefined || query.to >= query.from, {
    path: ['to'],
    params: { key: 'rangeBackwards' },
  });
export type ContractListQuery = z.infer<typeof contractListQuerySchema>;

export const contractListResponseSchema = z.object({
  data: z.array(contractSchema),
  /** More contracts matched than the list holds: narrow the filters. */
  truncated: z.boolean(),
});
export type ContractListResponse = z.infer<typeof contractListResponseSchema>;
