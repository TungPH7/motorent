import { NotFoundException } from '@nestjs/common';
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
