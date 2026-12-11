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
