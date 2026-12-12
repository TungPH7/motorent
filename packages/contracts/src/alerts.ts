import { z } from 'zod';
import { timestampSchema } from './dates.js';
import { entityIdSchema, personRefSchema } from './ids.js';
import { photoKindSchema } from './photos.js';

/** Required photos still missing this long after their occasion was saved are reported (§6.3.3). */
export const PHOTOS_ALERT_AFTER_MINUTES = 120;
/** A returned rental stops being reported for missing photos this many days after the return. */
export const PHOTOS_ALERT_RETURNED_DAYS = 30;
/** Backups run each night at 03:00; two hours of slack before the owner is told. */
export const BACKUP_STALE_AFTER_HOURS = 26;
export const CONTRACT_BOOK_MAX_SHEETS = 10_000;
export const CONTRACT_BOOK_PREFIX_MAX_LENGTH = 10;
/** Most skipped numbers one alert lists; `count` says how many in all. */
export const PAPER_NUMBER_ALERT_MAX_LIST = 20;
export const ALERT_NOTE_MAX_LENGTH = 300;

const PAPER_NUMBER_PATTERN = /^([A-Z]*)(\d{1,9})$/;

/** The book letters and the sheet number of a paper number's key ("A0007" → A, 7). */
export function parsePaperNumber(key: string): { prefix: string; number: number } | null {
  const match = PAPER_NUMBER_PATTERN.exec(key);
  if (match === null) return null;
  return { prefix: match[1] ?? '', number: Number(match[2]) };
}

/** The letters a book's prefix is matched by: "hd-" and "HD" are one book. */
export function bookPrefixKey(prefix: string): string {
  return prefix.toUpperCase().replace(/[^A-Z]/g, '');
}

/**
 * The sheets of a book skipped so far: from its first number up to the highest one used or
 * voided, those neither used nor voided (§6.3.4, "thiếu số hợp đồng").
 */
export function missingPaperNumbers(
  book: { firstNumber: number; lastNumber: number },
  used: readonly number[],
  voided: readonly number[],
): number[] {
  const inBook = (number: number) => number >= book.firstNumber && number <= book.lastNumber;
  const taken = new Set([...used, ...voided].filter(inBook));
  if (taken.size === 0) return [];
  const highest = Math.max(...taken);
  const missing: number[] = [];
  for (let number = book.firstNumber; number <= highest; number += 1) {
    if (!taken.has(number)) missing.push(number);
  }
  return missing;
}

export const ALERT_KINDS = [
  'PHOTOS_MISSING',
  'ODOMETER_MISMATCH',
  'PAPER_NUMBER_MISSING',
  'CASH_NOT_CLOSED',
  'CASH_TO_CONFIRM',
  'BACKUP_STALE',
] as const;
export type AlertKind = (typeof ALERT_KINDS)[number];

const contractRefSchema = z.object({ id: entityIdSchema, paperNumber: z.string() });
/** Stable across reads: `<kind>:<subject>`. */
const alertIdSchema = z.string().min(1);

export const alertSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('PHOTOS_MISSING'),
    id: alertIdSchema,
    occasion: z.enum(['CONTRACT', 'RETURN', 'SWAP']),
    contract: contractRefSchema,
    since: timestampSchema,
    missingKinds: z.array(photoKindSchema),
  }),
  z.object({
    kind: z.literal('ODOMETER_MISMATCH'),
    id: alertIdSchema,
    occasion: z.enum(['HANDOVER', 'SWAP']),
    /** The contract (handover) or the swap: what "Đã xem" names. */
    subjectId: entityIdSchema,
    contract: contractRefSchema,
    plate: z.string(),
    recordedKm: z.int(),
    enteredKm: z.int(),
    at: timestampSchema,
  }),
  z.object({
    kind: z.literal('PAPER_NUMBER_MISSING'),
    id: alertIdSchema,
    book: z.object({ id: entityIdSchema, prefix: z.string() }),
    numbers: z.array(z.int()).max(PAPER_NUMBER_ALERT_MAX_LIST),
    count: z.int(),
  }),
  z.object({
    kind: z.literal('CASH_NOT_CLOSED'),
    id: alertIdSchema,
    user: personRefSchema,
    /** The oldest cash movement not closed yet. */
    since: timestampSchema,
  }),
  z.object({
    kind: z.literal('CASH_TO_CONFIRM'),
    id: alertIdSchema,
    closingId: entityIdSchema,
    user: personRefSchema,
    countedVnd: z.int(),
    differenceVnd: z.int(),
    submittedAt: timestampSchema,
  }),
  z.object({
    kind: z.literal('BACKUP_STALE'),
    id: alertIdSchema,
    lastAt: timestampSchema.nullable(),
  }),
]);
export type Alert = z.infer<typeof alertSchema>;
export const alertListSchema = z.object({ data: z.array(alertSchema) });
export type AlertList = z.infer<typeof alertListSchema>;

export const acknowledgeAlertRequestSchema = z.strictObject({
  kind: z.literal('ODOMETER_MISMATCH'),
  subjectId: entityIdSchema,
  note: z.string().trim().min(1).max(ALERT_NOTE_MAX_LENGTH),
});
export type AcknowledgeAlertRequest = z.infer<typeof acknowledgeAlertRequestSchema>;

const sheetNumberSchema = z.int().min(0).max(999_999_999);

export const createContractBookRequestSchema = z
  .strictObject({
    /** Letters printed before the number, if any. */
    prefix: z
      .string()
      .trim()
      .max(CONTRACT_BOOK_PREFIX_MAX_LENGTH)
      .refine((prefix) => /^[A-Za-z .-]*$/.test(prefix), { params: { key: 'bookPrefixLetters' } }),
    firstNumber: sheetNumberSchema,
    lastNumber: sheetNumberSchema,
  })
  .superRefine((book, ctx) => {
    if (book.lastNumber < book.firstNumber) {
      ctx.addIssue({ code: 'custom', path: ['lastNumber'], params: { key: 'bookBackwards' } });
    } else if (book.lastNumber - book.firstNumber + 1 > CONTRACT_BOOK_MAX_SHEETS) {
      ctx.addIssue({ code: 'custom', path: ['lastNumber'], params: { key: 'bookTooLong' } });
    }
  });
export type CreateContractBookRequest = z.infer<typeof createContractBookRequestSchema>;

export const voidPaperNumberRequestSchema = z.strictObject({
  number: sheetNumberSchema,
  reason: z.string().trim().min(1).max(ALERT_NOTE_MAX_LENGTH),
});
export type VoidPaperNumberRequest = z.infer<typeof voidPaperNumberRequestSchema>;

export const contractBookSchema = z.object({
  id: entityIdSchema,
  prefix: z.string(),
  firstNumber: z.int(),
  lastNumber: z.int(),
  usedCount: z.int(),
  highestUsed: z.int().nullable(),
  missing: z.array(z.int()),
  voided: z.array(
    z.object({ number: z.int(), reason: z.string(), by: personRefSchema, at: timestampSchema }),
  ),
});
export type ContractBook = z.infer<typeof contractBookSchema>;
export const contractBookListSchema = z.object({ data: z.array(contractBookSchema) });
export type ContractBookList = z.infer<typeof contractBookListSchema>;
