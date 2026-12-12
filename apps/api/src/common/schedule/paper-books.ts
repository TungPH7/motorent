import { ConflictException } from '@nestjs/common';
import { missingPaperNumbers, parsePaperNumber } from '@motorent/contracts/alerts';
import { ERROR_CODES } from '@motorent/contracts/errors';
import type { Prisma } from '../../generated/prisma/client';

/** A sheet voided in a book cannot become a contract. */
export async function assertPaperNumberUsable(
  db: Prisma.TransactionClient,
  paperNumberKey: string,
): Promise<void> {
  const parsed = parsePaperNumber(paperNumberKey);
  if (parsed === null) return;
  const voided = await db.voidedPaperNumber.findFirst({
    where: {
      number: parsed.number,
      book: {
        prefixKey: parsed.prefix,
        firstNumber: { lte: parsed.number },
        lastNumber: { gte: parsed.number },
      },
    },
    select: { id: true },
  });
  if (voided !== null) {
    throw new ConflictException({
      code: ERROR_CODES.PAPER_NUMBER_VOIDED,
      message: 'The sheet with this number was voided.',
      errors: [{ field: 'paperNumber', message: ERROR_CODES.PAPER_NUMBER_VOIDED }],
    });
  }
}

const BOOK_INCLUDE = {
  voids: {
    include: { by: { select: { id: true, displayName: true } } },
    orderBy: { number: 'asc' },
  },
} satisfies Prisma.ContractBookInclude;
export type BookRow = Prisma.ContractBookGetPayload<{ include: typeof BOOK_INCLUDE }>;

/** A book with the sheets used so far and those skipped. */
export interface BookState {
  book: BookRow;
  used: number[];
  missing: number[];
}

/** Every book, oldest first, with the numbers its contracts use and the ones skipped. */
export async function bookStates(db: Prisma.TransactionClient): Promise<BookState[]> {
  const books = await db.contractBook.findMany({
    include: BOOK_INCLUDE,
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
  });
  return Promise.all(
    books.map(async (book) => {
      const contracts = await db.contract.findMany({
        where: { paperNumberKey: { startsWith: book.prefixKey } },
        select: { paperNumberKey: true },
      });
      const used = contracts
        .map((contract) => parsePaperNumber(contract.paperNumberKey))
        .filter(
          (parsed): parsed is { prefix: string; number: number } =>
            parsed !== null &&
            parsed.prefix === book.prefixKey &&
            parsed.number >= book.firstNumber &&
            parsed.number <= book.lastNumber,
        )
        .map((parsed) => parsed.number);
      const voided = book.voids.map((voidRow) => voidRow.number);
      return { book, used, missing: missingPaperNumbers(book, used, voided) };
    }),
  );
}
