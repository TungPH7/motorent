import type { ErrorCode, FieldError } from '@motorent/contracts/errors';

/** Codes the client adds for failures that never reached the api or could not be read. */
export type ClientErrorCode = 'NETWORK' | 'UNKNOWN';

/**
 * A failed api call. `code` is the api's stable code (translated as `errors.<code>`), or a client code.
 * It stays a string: a newer api may send a code this build does not know yet.
 */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: ErrorCode | ClientErrorCode | (string & {}),
    readonly fieldErrors: FieldError[] = [],
    options?: { cause?: unknown },
  ) {
    super(`API ${status} ${code}`, options);
    this.name = 'ApiError';
  }
}
