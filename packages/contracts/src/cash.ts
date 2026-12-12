import { z } from 'zod';
import {
  DEPOSIT_MOVEMENT_KINDS,
  PAYMENT_CATEGORIES,
  type DepositMovementKind,
  type LedgerMethod,
} from './contracts.js';
import { timestampSchema } from './dates.js';
import { entityIdSchema, personRefSchema } from './ids.js';
import { MAX_VND, vndSchema } from './money.js';

export const CASH_NOTE_MAX_LENGTH = 500;
/** Most closings one list returns, newest first. */
export const CASH_CLOSING_LIST_LIMIT = 100;
const CENTS_PER_UNIT = 100;

/** A payment as the drawer sees it. */
export interface CashPaymentInput {
  amountVnd: number;
  method: LedgerMethod;
  foreignCurrency: string | null;
  foreignAmount: string | null;
}

/** A deposit movement as the drawer sees it. */
export interface CashDepositInput {
  kind: DepositMovementKind;
  amountVnd: number;
  /** As stored: deposits are only ever cash or transfer. */
  method: LedgerMethod;
}

export interface ForeignCash {
  currency: string;
  /** Two decimals, as counted. */
  amount: string;
  /** What it was recorded as, in VND. */
  countedAsVnd: number;
}

export interface CashFigures {
  /** Cash payments in VND, give-backs included; foreign cash apart. */
  cashPaymentsVnd: number;
  depositsReceivedVnd: number;
  depositsRefundedVnd: number;
  /** What the drawer should hold in VND. */
  expectedVnd: number;
  foreignCash: ForeignCash[];
}

function toCents(amount: string): number {
  const [whole = '0', fraction = ''] = amount.replace('-', '').split('.');
  const cents = Number(whole) * CENTS_PER_UNIT + Number(fraction.padEnd(2, '0').slice(0, 2));
  return amount.startsWith('-') ? -cents : cents;
}

function fromCents(cents: number): string {
  const sign = cents < 0 ? '-' : '';
  const absolute = Math.abs(cents);
  const fraction = (absolute % CENTS_PER_UNIT).toString().padStart(2, '0');
  return `${sign}${Math.floor(absolute / CENTS_PER_UNIT).toString()}.${fraction}`;
}

/**
 * What a person's drawer should hold (§6.3.4): cash taken, plus cash deposits taken, less cash
 * deposits given back. Transfers go to the owner's account, and a deposit kept for charges was
 * already in the drawer since it was taken, so neither moves it. Foreign cash is counted apart.
 */
export function cashExpectation(
  payments: readonly CashPaymentInput[],
  deposits: readonly CashDepositInput[],
): CashFigures {
  let cashPaymentsVnd = 0;
  const foreign = new Map<string, { cents: number; vnd: number }>();
  for (const payment of payments) {
    if (payment.method !== 'CASH') continue;
    if (payment.foreignCurrency === null || payment.foreignAmount === null) {
      cashPaymentsVnd += payment.amountVnd;
      continue;
    }
    const sum = foreign.get(payment.foreignCurrency) ?? { cents: 0, vnd: 0 };
    sum.cents += toCents(payment.foreignAmount);
    sum.vnd += payment.amountVnd;
    foreign.set(payment.foreignCurrency, sum);
  }
  const cashDeposits = (kind: DepositMovementKind) =>
    deposits
      .filter((deposit) => deposit.kind === kind && deposit.method === 'CASH')
      .reduce((total, deposit) => total + deposit.amountVnd, 0);
  const depositsReceivedVnd = cashDeposits('RECEIVED');
  const depositsRefundedVnd = cashDeposits('REFUNDED');
  return {
    cashPaymentsVnd,
    depositsReceivedVnd,
    depositsRefundedVnd,
    expectedVnd: cashPaymentsVnd + depositsReceivedVnd - depositsRefundedVnd,
    foreignCash: [...foreign]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([currency, sum]) => ({
        currency,
        amount: fromCents(sum.cents),
        countedAsVnd: sum.vnd,
      })),
  };
}

/**
 * Foreign cash that pays several lines at once (a delivery fee and the rent, the charges of a
 * return), shared out by each line's VND to the cent; the cents left go to the largest shares.
 * Each line then carries its own part, so the drawer counts all of it as foreign cash.
 */
export function splitForeignCash(amount: number, lineVnds: readonly number[]): number[] {
  const cents = Math.round(amount * CENTS_PER_UNIT);
  const total = lineVnds.reduce((sum, vnd) => sum + Math.max(vnd, 0), 0);
  if (total === 0) return lineVnds.map((_, index) => (index === 0 ? amount : 0));
  const shares = lineVnds.map((vnd, index) => {
    const exact = (cents * Math.max(vnd, 0)) / total;
    return { index, cents: Math.floor(exact), rest: exact - Math.floor(exact) };
  });
  let left = cents - shares.reduce((sum, share) => sum + share.cents, 0);
  for (const share of [...shares].sort((a, b) => b.rest - a.rest || a.index - b.index)) {
    if (left === 0) break;
    share.cents += 1;
    left -= 1;
  }
  return shares.map((share) => share.cents / CENTS_PER_UNIT);
}

/** A count that differs from what was expected needs a word on why. */
export function closingNeedsNote(expectedVnd: number, countedVnd: number, note: string): boolean {
  return countedVnd !== expectedVnd && note.trim() === '';
}

const signedVndSchema = z.int().min(-MAX_VND).max(MAX_VND);

export const submitCashClosingRequestSchema = z.strictObject({
  /** The form's own id: sent again after a lost answer, it finds the same closing. */
  requestId: z.uuid(),
  /** What the person saw expected: a different figure now means the drawer moved meanwhile. */
  expectedVnd: signedVndSchema,
  countedVnd: vndSchema,
  /**
   * Cash the owner handed the person in the period (change for refunds): the drawer holds it on
   * top of what was expected.
   */
  receivedFromOwnerVnd: vndSchema.default(0),
  note: z.string().trim().max(CASH_NOTE_MAX_LENGTH),
  /** The owner closes the drawer of someone who cannot (gone, or away); none: one's own. */
  userId: entityIdSchema.optional(),
});
export type SubmitCashClosingRequest = z.infer<typeof submitCashClosingRequestSchema>;

export const cashClosingListQuerySchema = z.object({
  userId: entityIdSchema.optional(),
  unconfirmed: z.stringbool().optional(),
});
export type CashClosingListQuery = z.infer<typeof cashClosingListQuerySchema>;

export const cashPeriodQuerySchema = z.object({ userId: entityIdSchema.optional() });
export type CashPeriodQuery = z.infer<typeof cashPeriodQuerySchema>;

export const cashFiguresSchema = z.object({
  cashPaymentsVnd: signedVndSchema,
  depositsReceivedVnd: signedVndSchema,
  depositsRefundedVnd: signedVndSchema,
  expectedVnd: signedVndSchema,
  foreignCash: z.array(
    z.object({ currency: z.string(), amount: z.string(), countedAsVnd: signedVndSchema }),
  ),
});

const contractRefSchema = z.object({ id: entityIdSchema, paperNumber: z.string() });

/** The cash a person handled since their last closing. */
export const cashPeriodSchema = z.object({
  user: personRefSchema,
  /** The end of the last closing; null before the first one. */
  from: timestampSchema.nullable(),
  until: timestampSchema,
  figures: cashFiguresSchema,
  payments: z.array(
    z.object({
      id: entityIdSchema,
      receivedAt: timestampSchema,
      category: z.enum(PAYMENT_CATEGORIES),
      amountVnd: signedVndSchema,
      foreignCurrency: z.string().nullable(),
      foreignAmount: z.string().nullable(),
      contract: contractRefSchema,
    }),
  ),
  deposits: z.array(
    z.object({
      id: entityIdSchema,
      at: timestampSchema,
      kind: z.enum(DEPOSIT_MOVEMENT_KINDS),
      amountVnd: signedVndSchema,
      contract: contractRefSchema,
    }),
  ),
});
export type CashPeriod = z.infer<typeof cashPeriodSchema>;

export const cashClosingSchema = z.object({
  id: entityIdSchema,
  user: personRefSchema,
  from: timestampSchema.nullable(),
  until: timestampSchema,
  figures: cashFiguresSchema,
  receivedFromOwnerVnd: vndSchema,
  countedVnd: vndSchema,
  /** Counted less (expected plus what the owner handed over). */
  differenceVnd: signedVndSchema,
  /** Who counted: the person, or the owner closing for them. */
  closedBy: personRefSchema,
  note: z.string(),
  submittedAt: timestampSchema,
  confirmedBy: personRefSchema.nullable(),
  confirmedAt: timestampSchema.nullable(),
});
export type CashClosing = z.infer<typeof cashClosingSchema>;
export const cashClosingListSchema = z.object({ data: z.array(cashClosingSchema) });
export type CashClosingList = z.infer<typeof cashClosingListSchema>;

/** The deposits the whole shop holds now, by how they were taken. */
export const depositsHeldSchema = z.object({ cashVnd: z.int(), transferVnd: z.int() });
export type DepositsHeld = z.infer<typeof depositsHeldSchema>;
