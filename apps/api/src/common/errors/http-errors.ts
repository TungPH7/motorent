import { ConflictException, NotFoundException } from '@nestjs/common';
import { ERROR_CODES } from '@motorent/contracts/errors';
import { Prisma } from '../../generated/prisma/client';

/** 404 with the stable NOT_FOUND code. */
export function notFound(message: string): NotFoundException {
  return new NotFoundException({ code: ERROR_CODES.NOT_FOUND, message });
}

/** A unique constraint refused the write (Prisma P2002). */
export function isUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
}

/** 409 IN_USE: something still in use depends on the record being retired. */
export function inUse(message: string): ConflictException {
  return new ConflictException({
    code: ERROR_CODES.IN_USE,
    message,
    errors: [{ field: 'isActive', message: ERROR_CODES.IN_USE }],
  });
}

/** The columns of the unique index a P2002 broke, from the driver adapter's error. */
function violatedFields(error: Prisma.PrismaClientKnownRequestError): string[] {
  const meta: unknown = error.meta;
  if (typeof meta !== 'object' || meta === null || !('driverAdapterError' in meta)) return [];
  const adapter = meta.driverAdapterError;
  if (typeof adapter !== 'object' || adapter === null || !('cause' in adapter)) return [];
  const cause = adapter.cause;
  if (typeof cause !== 'object' || cause === null || !('constraint' in cause)) return [];
  const constraint = cause.constraint;
  if (typeof constraint !== 'object' || constraint === null || !('fields' in constraint)) return [];
  const fields = constraint.fields;
  return Array.isArray(fields) ? fields.filter((f): f is string => typeof f === 'string') : [];
}

/**
 * A unique violation on a slug index (the draft slug or the slug on the web), and on nothing else.
 * An error whose constraint cannot be read is not a slug violation.
 */
export function isSlugViolation(error: unknown): boolean {
  if (!isUniqueViolation(error) || !(error instanceof Prisma.PrismaClientKnownRequestError)) {
    return false;
  }
  const fields = violatedFields(error);
  return fields.includes('slug') || fields.includes('published_slug');
}

/**
 * A unique violation on the index of a page or of a bike model (one article each), and on nothing
 * else. An error whose constraint cannot be read is not one.
 */
export function isArticleTargetViolation(error: unknown): boolean {
  if (!isUniqueViolation(error) || !(error instanceof Prisma.PrismaClientKnownRequestError)) {
    return false;
  }
  const fields = violatedFields(error);
  return fields.includes('page') || fields.includes('model_id');
}
