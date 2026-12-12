import { ConflictException, Injectable, UnprocessableEntityException } from '@nestjs/common';
import {
  bookPrefixKey,
  type ContractBook,
  type ContractBookList,
  type CreateContractBookRequest,
  type VoidPaperNumberRequest,
} from '@motorent/contracts/alerts';
import { ERROR_CODES } from '@motorent/contracts/errors';
import { notFound } from '../../common/errors/http-errors';
import { bookStates, type BookState } from '../../common/schedule/paper-books';
import { PrismaService } from '../../database/prisma.service';
import { Prisma } from '../../generated/prisma/client';
import { AuditService } from '../audit/audit.service';

function toBook(state: BookState): ContractBook {
  const { book, used, missing } = state;
  return {
    id: book.id,
    prefix: book.prefix,
    firstNumber: book.firstNumber,
    lastNumber: book.lastNumber,
    usedCount: used.length,
    highestUsed: used.length === 0 ? null : Math.max(...used),
    missing,
    voided: book.voids.map((voidRow) => ({
      number: voidRow.number,
      reason: voidRow.reason,
      by: voidRow.by,
      at: voidRow.at.toISOString(),
    })),
  };
}

/** Cuốn hợp đồng (ADM-SET04, owner): the printed books, their skipped and voided numbers. */
@Injectable()
export class ContractBooksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async list(): Promise<ContractBookList> {
    return { data: (await bookStates(this.prisma)).map(toBook) };
  }

  create(actorId: string, input: CreateContractBookRequest): Promise<ContractBook> {
    const prefixKey = bookPrefixKey(input.prefix);
    return this.prisma.$transaction(
      async (tx) => {
        const overlapping = await tx.contractBook.findFirst({
          where: {
            prefixKey,
            firstNumber: { lte: input.lastNumber },
            lastNumber: { gte: input.firstNumber },
          },
          select: { id: true },
        });
        if (overlapping !== null) {
          throw new ConflictException({
            code: ERROR_CODES.CONTRACT_BOOK_OVERLAP,
            message: 'A book with these letters already covers some of these numbers.',
            errors: [{ field: 'firstNumber', message: ERROR_CODES.CONTRACT_BOOK_OVERLAP }],
          });
        }
        const row = await tx.contractBook.create({
          data: { ...input, prefixKey, createdById: actorId },
        });
        await this.audit.record(tx, {
          actorId,
          action: 'CONTRACT_BOOK_CREATED',
          entityType: 'ContractBook',
          entityId: row.id,
          before: null,
          after: row,
        });
        const state = (await bookStates(tx)).find((candidate) => candidate.book.id === row.id);
        if (state === undefined) throw notFound('No such book.');
        return toBook(state);
      },
      // Two books saved at once must not both pass the overlap check.
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  }

  /** Voids a sheet: 201, or 200 when it was voided already. */
  voidNumber(
    actorId: string,
    bookId: string,
    input: VoidPaperNumberRequest,
  ): Promise<{ created: boolean; book: ContractBook }> {
    return this.prisma.$transaction(async (tx) => {
      const rows = await tx.$queryRaw<{ id: string }[]>(
        Prisma.sql`SELECT id FROM contract_books WHERE id = ${bookId} FOR UPDATE`,
      );
      if (rows.length === 0) throw notFound('No such book.');
      const states = await bookStates(tx);
      const state = states.find((candidate) => candidate.book.id === bookId);
      if (state === undefined) throw notFound('No such book.');
      const { book } = state;
      if (input.number < book.firstNumber || input.number > book.lastNumber) {
        throw new UnprocessableEntityException({
          code: ERROR_CODES.PAPER_NUMBER_OUTSIDE_BOOK,
          message: 'The number is not in this book.',
          errors: [{ field: 'number', message: ERROR_CODES.PAPER_NUMBER_OUTSIDE_BOOK }],
        });
      }
      if (book.voids.some((voidRow) => voidRow.number === input.number)) {
        return { created: false, book: toBook(state) };
      }
      if (state.used.includes(input.number)) {
        throw new ConflictException({
          code: ERROR_CODES.PAPER_NUMBER_USED,
          message: 'A contract carries this number.',
          errors: [{ field: 'number', message: ERROR_CODES.PAPER_NUMBER_USED }],
        });
      }
      const row = await tx.voidedPaperNumber.create({
        data: { bookId, number: input.number, reason: input.reason, byId: actorId },
      });
      await this.audit.record(tx, {
        actorId,
        action: 'PAPER_NUMBER_VOIDED',
        entityType: 'ContractBook',
        entityId: bookId,
        before: null,
        after: row,
      });
      const after = (await bookStates(tx)).find((candidate) => candidate.book.id === bookId);
      if (after === undefined) throw notFound('No such book.');
      return { created: true, book: toBook(after) };
    });
  }
}
