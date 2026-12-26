import { z } from 'zod';

/** Stable error codes of the api. The UI translates each one (`errors.<CODE>`). */
export const ERROR_CODES = {
  VALIDATION_FAILED: 'VALIDATION_FAILED',
  AUTH_REQUIRED: 'AUTH_REQUIRED',
  AUTH_INVALID_CREDENTIALS: 'AUTH_INVALID_CREDENTIALS',
  AUTH_ACCOUNT_DISABLED: 'AUTH_ACCOUNT_DISABLED',
  AUTH_REFRESH_INVALID: 'AUTH_REFRESH_INVALID',
  CSRF_HEADER_MISSING: 'CSRF_HEADER_MISSING',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  CONFLICT_USERNAME_TAKEN: 'CONFLICT_USERNAME_TAKEN',
  OWNER_REQUIRED: 'OWNER_REQUIRED',
  /** Another vehicle already has this plate, however it was typed. */
  CONFLICT_PLATE_TAKEN: 'CONFLICT_PLATE_TAKEN',
  /** Another bike model already has this slug (its address on the public site). */
  CONFLICT_SLUG_TAKEN: 'CONFLICT_SLUG_TAKEN',
  /** A vehicle cannot be put on a model or location that is no longer in use. */
  REFERENCE_INACTIVE: 'REFERENCE_INACTIVE',
  /** A model or location still has vehicles in use, so it cannot be retired. */
  IN_USE: 'IN_USE',
  /** Another customer already has this document, however it was typed. */
  CONFLICT_DOCUMENT_TAKEN: 'CONFLICT_DOCUMENT_TAKEN',
  /** The bike is held over the same time (or in maintenance) and staff did not confirm. */
  SCHEDULE_CONFLICT: 'SCHEDULE_CONFLICT',
  /** A cancelled or converted hold cannot change any more. */
  HOLD_CLOSED: 'HOLD_CLOSED',
  /** The distance service is not set up, or did not answer. */
  DISTANCE_UNAVAILABLE: 'DISTANCE_UNAVAILABLE',
  /** The distance service found no road to the address. */
  ADDRESS_NOT_FOUND: 'ADDRESS_NOT_FOUND',
  /** Another contract already has this paper number, however it was typed. */
  CONFLICT_PAPER_NUMBER_TAKEN: 'CONFLICT_PAPER_NUMBER_TAKEN',
  /** The drawer moved (a payment, a deposit) since the count was read: read it again. */
  CASH_CHANGED: 'CASH_CHANGED',
  /** A count that differs from what was expected needs a note. */
  CASH_NOTE_REQUIRED: 'CASH_NOTE_REQUIRED',
  /** No cash moved since the last closing and none was counted: there is nothing to close. */
  CASH_NOTHING_TO_CLOSE: 'CASH_NOTHING_TO_CLOSE',
  /** A book with the same letters already covers some of these numbers. */
  CONTRACT_BOOK_OVERLAP: 'CONTRACT_BOOK_OVERLAP',
  /** A contract was entered with this number: it cannot be voided. */
  PAPER_NUMBER_USED: 'PAPER_NUMBER_USED',
  /** The number is not in this book. */
  PAPER_NUMBER_OUTSIDE_BOOK: 'PAPER_NUMBER_OUTSIDE_BOOK',
  /** The sheet with this number was voided: no contract can carry it. */
  PAPER_NUMBER_VOIDED: 'PAPER_NUMBER_VOIDED',
  /** A contract needs the guest's passport or ID card on file. */
  CUSTOMER_DOCUMENT_REQUIRED: 'CUSTOMER_DOCUMENT_REQUIRED',
  /** The paper amount differs from the listed price and no reason was given. */
  ADJUSTMENT_REASON_REQUIRED: 'ADJUSTMENT_REASON_REQUIRED',
  /** A rider without a valid licence for the model, and no signed undertaking ticked. */
  UNLICENSED_NOT_ACKNOWLEDGED: 'UNLICENSED_NOT_ACKNOWLEDGED',
  /** The upload is not a JPEG photo. */
  PHOTO_INVALID: 'PHOTO_INVALID',
  /** The upload is larger than a compressed photo can be. */
  PHOTO_TOO_LARGE: 'PHOTO_TOO_LARGE',
  /** The depth map is not a PNG the api can read. */
  DEPTH_MAP_INVALID: 'DEPTH_MAP_INVALID',
  /** The depth map is over the size limit, in bytes or on its long edge. */
  DEPTH_MAP_TOO_LARGE: 'DEPTH_MAP_TOO_LARGE',
  /** The depth map does not have the shape of its photo. */
  DEPTH_MAP_MISMATCH: 'DEPTH_MAP_MISMATCH',
  /** Only model photos take a depth map. */
  DEPTH_MAP_MODEL_ONLY: 'DEPTH_MAP_MODEL_ONLY',
  /** The request body is larger than the api reads (a JSON body past 1 MB). */
  PAYLOAD_TOO_LARGE: 'PAYLOAD_TOO_LARGE',
  /** The contract changed since the correction form read it (an addendum, another correction). */
  CONTRACT_CHANGED: 'CONTRACT_CHANGED',
  /** The contract is returned: no more addenda, returns or corrections. */
  CONTRACT_NOT_ACTIVE: 'CONTRACT_NOT_ACTIVE',
  /** An extension must move the return later. */
  EXTENSION_NOT_LATER: 'EXTENSION_NOT_LATER',
  /** A swap must hand over another bike than the one the guest has. */
  SWAP_SAME_VEHICLE: 'SWAP_SAME_VEHICLE',
  /** A swap or return time before the bike was handed over, or after now. */
  TIME_OUT_OF_RANGE: 'TIME_OUT_OF_RANGE',
  /** The odometer reads less than when this bike was handed over. */
  ODOMETER_BELOW_HANDOVER: 'ODOMETER_BELOW_HANDOVER',
  /** A fee table item the owner no longer uses. */
  FEE_ITEM_INACTIVE: 'FEE_ITEM_INACTIVE',
  /** The page or bike model already has its article: open it instead of starting another. */
  CONFLICT_ARTICLE_EXISTS: 'CONFLICT_ARTICLE_EXISTS',
  /** Someone saved this article tab since the form read it: read it again. */
  ARTICLE_CHANGED: 'ARTICLE_CHANGED',
  /** The tab lacks something a published article needs (title, slug, description, text). */
  ARTICLE_NOT_PUBLISHABLE: 'ARTICLE_NOT_PUBLISHABLE',
  /** The preview address cannot be made: the site address is not set. */
  PREVIEW_UNAVAILABLE: 'PREVIEW_UNAVAILABLE',
  /** Tokens are for active writer accounts only. */
  API_TOKEN_WRITER_ONLY: 'API_TOKEN_WRITER_ONLY',
  /** The writer already holds the most unrevoked tokens allowed. */
  API_TOKEN_LIMIT: 'API_TOKEN_LIMIT',
  /** This action needs a password sign-in (a session); a token cannot do it. */
  API_TOKEN_NOT_ALLOWED: 'API_TOKEN_NOT_ALLOWED',
  RATE_LIMITED: 'RATE_LIMITED',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
} as const;

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];

export const errorCodeSchema = z.enum(ERROR_CODES);

export const fieldErrorSchema = z.object({
  field: z.string().optional(),
  message: z.string(),
});

export type FieldError = z.infer<typeof fieldErrorSchema>;

/**
 * RFC 9457 Problem Details, as the api sends them (`application/problem+json`).
 * `code` stays a plain string so a client keeps working when a newer api adds a code.
 */
export const problemDetailsSchema = z.object({
  type: z.string(),
  title: z.string(),
  status: z.number().int(),
  detail: z.string().optional(),
  instance: z.string().optional(),
  code: z.string().optional(),
  errors: z.array(fieldErrorSchema).optional(),
  traceId: z.string().optional(),
});

export type ProblemDetails = z.infer<typeof problemDetailsSchema>;
