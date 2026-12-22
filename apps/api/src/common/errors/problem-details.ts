import { HttpException, HttpStatus } from '@nestjs/common';
import { ERROR_CODES, type FieldError, type ProblemDetails } from '@motorent/contracts/errors';
import { STATUS_CODES } from 'node:http';

/** Recognises a known Prisma request error by shape (no instanceof across module copies). */
function isPrismaKnownRequestError(
  e: unknown,
): e is { name: string; code: string; message: string } {
  return (
    typeof e === 'object' &&
    e !== null &&
    (e as { name?: unknown }).name === 'PrismaClientKnownRequestError' &&
    typeof (e as { code?: unknown }).code === 'string'
  );
}

/** The error the JSON body parser raises when a body passes the size limit. */
function isBodyTooLarge(e: unknown): boolean {
  return (
    typeof e === 'object' && e !== null && (e as { type?: unknown }).type === 'entity.too.large'
  );
}

function mapPrisma(code: string): { status: number; detail: string } {
  switch (code) {
    case 'P2002':
      return { status: HttpStatus.CONFLICT, detail: 'Unique constraint violated.' };
    case 'P2025':
      return { status: HttpStatus.NOT_FOUND, detail: 'Record not found.' };
    case 'P2003':
      return { status: HttpStatus.BAD_REQUEST, detail: 'Invalid reference (foreign key).' };
    default:
      return { status: HttpStatus.INTERNAL_SERVER_ERROR, detail: 'Database error.' };
  }
}

/** The stable code for a status, when the exception did not name one. */
function codeForStatus(status: number): string {
  if (status === 401) return ERROR_CODES.AUTH_REQUIRED;
  if (status === 403) return ERROR_CODES.FORBIDDEN;
  if (status === 404) return ERROR_CODES.NOT_FOUND;
  if (status === 409) return ERROR_CODES.CONFLICT;
  if (status === 429) return ERROR_CODES.RATE_LIMITED;
  if (status === 413) return ERROR_CODES.PAYLOAD_TOO_LARGE;
  if (status >= 500) return ERROR_CODES.INTERNAL_ERROR;
  return ERROR_CODES.VALIDATION_FAILED;
}

function isFieldError(value: unknown): value is FieldError {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as { message?: unknown }).message === 'string'
  );
}

/**
 * Turns any exception into RFC 9457 Problem Details.
 * - HttpException: keeps the status; reads `code`, `message` and `errors` from an object response;
 *   an array `message` (class-validator) becomes `errors[]`.
 * - A body past the JSON size limit: 413.
 * - Known Prisma errors: P2002 → 409, P2025 → 404, P2003 → 400.
 * - Anything else: 500 with a generic detail (the original message never leaves the api).
 * Every problem carries a stable `code`: the one given, or one derived from the status.
 */
export function toProblemDetails(
  exception: unknown,
  instance: string,
  traceId: string | undefined,
): { status: number; body: ProblemDetails } {
  let status: number = HttpStatus.INTERNAL_SERVER_ERROR;
  let detail: string | undefined = 'An unexpected error occurred.';
  let code: string | undefined;
  let errors: FieldError[] | undefined;

  if (exception instanceof HttpException) {
    status = exception.getStatus();
    const response = exception.getResponse();
    detail = exception.message;
    if (typeof response === 'string') {
      detail = response;
    } else if (typeof response === 'object' && response !== null) {
      const body = response as Record<string, unknown>;
      if (typeof body.code === 'string') code = body.code;
      if (Array.isArray(body.errors)) errors = body.errors.filter(isFieldError);
      if (Array.isArray(body.message)) {
        errors = body.message.map((m) => ({ message: String(m) }));
        detail = 'Invalid input.';
      } else if (typeof body.message === 'string') {
        detail = body.message;
      }
    }
  } else if (isBodyTooLarge(exception)) {
    status = HttpStatus.PAYLOAD_TOO_LARGE;
    detail = 'The request body is larger than the api accepts.';
  } else if (isPrismaKnownRequestError(exception)) {
    const mapped = mapPrisma(exception.code);
    status = mapped.status;
    detail = mapped.detail;
  }

  const body: ProblemDetails = {
    type: 'about:blank',
    title: STATUS_CODES[status] ?? 'Error',
    status,
    detail,
    instance,
    code: code ?? codeForStatus(status),
    errors,
    traceId,
  };
  return { status, body };
}
