import {
  ConflictException,
  ForbiddenException,
  Injectable,
  UnprocessableEntityException,
} from '@nestjs/common';
import {
  CASH_CLOSING_LIST_LIMIT,
  cashExpectation,
  closingNeedsNote,
  type CashClosing,
  type CashClosingList,
  type CashClosingListQuery,
  type CashFigures,
  type CashPeriod,
  type DepositsHeld,
  type ForeignCash,
  type SubmitCashClosingRequest,
} from '@motorent/contracts/cash';
import { ERROR_CODES } from '@motorent/contracts/errors';
import type { Role } from '@motorent/contracts/roles';
import { Clock } from '../../common/clock/clock';
import { notFound } from '../../common/errors/http-errors';
import { PrismaService } from '../../database/prisma.service';
import { Prisma } from '../../generated/prisma/client';
import { AuditService } from '../audit/audit.service';

/** Who asks: their id and role. */
export interface CashActor {
  id: string;
  role: Role;
}

const CLOSING_INCLUDE = {
  user: { select: { id: true, displayName: true } },
  confirmedBy: { select: { id: true, displayName: true } },
  closedBy: { select: { id: true, displayName: true } },
} satisfies Prisma.CashClosingInclude;
type ClosingRow = Prisma.CashClosingGetPayload<{ include: typeof CLOSING_INCLUDE }>;

const CONTRACT_REF = { select: { id: true, paperNumber: true } } as const;

function toClosing(row: ClosingRow): CashClosing {
  return {
    id: row.id,
    user: row.user,
    from: row.fromAt?.toISOString() ?? null,
    until: row.untilAt.toISOString(),
    figures: {
      cashPaymentsVnd: row.cashPaymentsVnd,
      depositsReceivedVnd: row.depositsReceivedVnd,
      depositsRefundedVnd: row.depositsRefundedVnd,
      expectedVnd: row.expectedVnd,
      foreignCash: row.foreignCash as unknown as ForeignCash[],
    },
    receivedFromOwnerVnd: row.receivedFromOwnerVnd,
    countedVnd: row.countedVnd,
    differenceVnd: row.differenceVnd,
    closedBy: row.closedBy,
    note: row.note,
    submittedAt: row.submittedAt.toISOString(),
    confirmedBy: row.confirmedBy,
    confirmedAt: row.confirmedAt?.toISOString() ?? null,
  };
}

function forbidden(): ForbiddenException {
  return new ForbiddenException({ code: ERROR_CODES.FORBIDDEN, message: 'Not allowed.' });
}

/**
 * Tiền cuối ngày (ADM-CASH01, spec §6.3.4): each person's cash since their last closing, the
 * count they hand in, and the owner's confirmation that the money arrived.
 */
@Injectable()
export class CashClosingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: Clock,
    private readonly audit: AuditService,
  ) {}

  /** A person's open period up to now; staff only see their own. */
  async current(actor: CashActor, userId: string | undefined): Promise<CashPeriod> {
    const targetId = userId ?? actor.id;
    if (targetId !== actor.id && actor.role !== 'OWNER') throw forbidden();
    return this.openPeriod(this.prisma, targetId, this.clock.now());
  }

  /** The deposits the whole shop holds now, by how they were taken. */
  async depositsHeld(): Promise<DepositsHeld> {
    const rows = await this.prisma.depositMovement.groupBy({
      by: ['method', 'kind'],
      where: { contract: { status: 'ACTIVE' } },
      _sum: { amountVnd: true },
    });
    const held = { cashVnd: 0, transferVnd: 0 };
    for (const row of rows) {
      const amount = (row._sum.amountVnd ?? 0) * (row.kind === 'RECEIVED' ? 1 : -1);
      if (row.method === 'CASH') held.cashVnd += amount;
      else held.transferVnd += amount;
    }
    return held;
  }

  async list(actor: CashActor, query: CashClosingListQuery): Promise<CashClosingList> {
    const userId = actor.role === 'OWNER' ? query.userId : actor.id;
    const rows = await this.prisma.cashClosing.findMany({
      where: {
        ...(userId === undefined ? {} : { userId }),
        ...(query.unconfirmed === true ? { confirmedAt: null } : {}),
      },
      include: CLOSING_INCLUDE,
      orderBy: [{ untilAt: 'desc' }, { id: 'asc' }],
      take: CASH_CLOSING_LIST_LIMIT,
    });
    return { data: rows.map(toClosing) };
  }

  /**
   * Closes a drawer at now: one's own, or, for the owner, that of someone who cannot (gone, away).
   * The figures seen must still hold; the drawer holds them plus the cash the owner handed over,
   * a count off that needs a note, and the same request again is the same closing.
   */
  submit(
    actor: CashActor,
    input: SubmitCashClosingRequest,
  ): Promise<{ created: boolean; closing: CashClosing }> {
    return this.prisma.$transaction(async (tx) => {
      const userId = input.userId ?? actor.id;
      if (userId !== actor.id && actor.role !== 'OWNER') throw forbidden();
      // One closing of a person at a time: lock their user row.
      const found = await tx.$queryRaw<{ id: string }[]>(
        Prisma.sql`SELECT id FROM users WHERE id = ${userId} FOR UPDATE`,
      );
      if (found.length === 0) throw notFound('No such user.');
      const saved = await tx.cashClosing.findUnique({
        where: { requestId: input.requestId },
        include: CLOSING_INCLUDE,
      });
      if (saved !== null) {
        if (saved.closedById !== actor.id) throw forbidden();
        return { created: false, closing: toClosing(saved) };
      }
      const now = this.clock.now();
      const period = await this.openPeriod(tx, userId, now);
      if (period.figures.expectedVnd !== input.expectedVnd) {
        throw new ConflictException({
          code: ERROR_CODES.CASH_CHANGED,
          message: 'The drawer moved since it was read.',
        });
      }
      const nothingMoved =
        period.payments.length === 0 &&
        period.deposits.length === 0 &&
        input.countedVnd === 0 &&
        input.receivedFromOwnerVnd === 0;
      if (nothingMoved) {
        throw new UnprocessableEntityException({
          code: ERROR_CODES.CASH_NOTHING_TO_CLOSE,
          message: 'No cash moved and none was counted: there is nothing to close.',
        });
      }
      const heldVnd = input.expectedVnd + input.receivedFromOwnerVnd;
      if (closingNeedsNote(heldVnd, input.countedVnd, input.note)) {
        throw new UnprocessableEntityException({
          code: ERROR_CODES.CASH_NOTE_REQUIRED,
          message: 'A count off the expected figure needs a note.',
          errors: [{ field: 'note', message: ERROR_CODES.CASH_NOTE_REQUIRED }],
        });
      }
      // The owner hands their own drawer to themselves, and counts one they close for someone.
      const owner = actor.role === 'OWNER';
      const row = await tx.cashClosing.create({
        data: {
          requestId: input.requestId,
          userId,
          closedById: actor.id,
          fromAt: period.from === null ? null : new Date(period.from),
          untilAt: now,
          ...figureColumns(period.figures),
          receivedFromOwnerVnd: input.receivedFromOwnerVnd,
          countedVnd: input.countedVnd,
          differenceVnd: input.countedVnd - heldVnd,
          note: input.note,
          submittedAt: now,
          ...(owner ? { confirmedById: actor.id, confirmedAt: now } : {}),
        },
        include: CLOSING_INCLUDE,
      });
      await this.stamp(tx, row.id, period);
      const closing = toClosing(row);
      await this.audit.record(tx, {
        actorId: actor.id,
        action: 'CASH_CLOSING_SUBMITTED',
        entityType: 'CashClosing',
        entityId: row.id,
        before: null,
        after: closing,
      });
      return { created: true, closing };
    });
  }

  /** The owner has the money: a second confirmation changes nothing. */
  confirm(actorId: string, id: string): Promise<CashClosing> {
    return this.prisma.$transaction(async (tx) => {
      const rows = await tx.$queryRaw<{ id: string }[]>(
        Prisma.sql`SELECT id FROM cash_closings WHERE id = ${id} FOR UPDATE`,
      );
      if (rows.length === 0) throw notFound('No such closing.');
      const current = await tx.cashClosing.findUniqueOrThrow({
        where: { id },
        include: CLOSING_INCLUDE,
      });
      if (current.confirmedAt !== null) return toClosing(current);
      const row = await tx.cashClosing.update({
        where: { id },
        data: { confirmedById: actorId, confirmedAt: this.clock.now() },
        include: CLOSING_INCLUDE,
      });
      await this.audit.record(tx, {
        actorId,
        action: 'CASH_CLOSING_CONFIRMED',
        entityType: 'CashClosing',
        entityId: id,
        before: toClosing(current),
        after: toClosing(row),
      });
      return toClosing(row);
    });
  }

  /**
   * Marks the rows a closing counted as its own. Under the person's lock no other closing takes
   * them; a row that is gone or taken all the same means the drawer moved, and nothing is saved.
   */
  private async stamp(
    tx: Prisma.TransactionClient,
    cashClosingId: string,
    period: CashPeriod,
  ): Promise<void> {
    const paymentIds = period.payments.map((payment) => payment.id);
    const depositIds = period.deposits.map((deposit) => deposit.id);
    const [payments, deposits] = await Promise.all([
      tx.payment.updateMany({
        where: { id: { in: paymentIds }, cashClosingId: null },
        data: { cashClosingId },
      }),
      tx.depositMovement.updateMany({
        where: { id: { in: depositIds }, cashClosingId: null },
        data: { cashClosingId },
      }),
    ]);
    if (payments.count !== paymentIds.length || deposits.count !== depositIds.length) {
      throw new ConflictException({
        code: ERROR_CODES.CASH_CHANGED,
        message: 'The drawer moved since it was read.',
      });
    }
  }

  /**
   * A person's cash not yet in a closing, up to `until`: cash payments, and cash deposits taken or
   * given back. A deposit kept for charges never leaves the drawer, so it is not listed. A row saved
   * late (its time before the last closing, its commit after that closing read) is still here.
   * `from` is the last closing's end, for display.
   */
  async openPeriod(db: Prisma.TransactionClient, userId: string, until: Date): Promise<CashPeriod> {
    const user = await db.user.findUnique({
      where: { id: userId },
      select: { id: true, displayName: true },
    });
    if (user === null) throw notFound('No such user.');
    const last = await db.cashClosing.findFirst({
      where: { userId },
      orderBy: [{ untilAt: 'desc' }, { id: 'asc' }],
      select: { untilAt: true },
    });
    const from = last?.untilAt ?? null;
    const [payments, deposits] = await Promise.all([
      db.payment.findMany({
        where: {
          receivedById: userId,
          method: 'CASH',
          cashClosingId: null,
          receivedAt: { lte: until },
        },
        include: { contract: CONTRACT_REF },
        orderBy: [{ receivedAt: 'asc' }, { id: 'asc' }],
      }),
      db.depositMovement.findMany({
        where: {
          byId: userId,
          method: 'CASH',
          kind: { in: ['RECEIVED', 'REFUNDED'] },
          cashClosingId: null,
          at: { lte: until },
        },
        include: { contract: CONTRACT_REF },
        orderBy: [{ at: 'asc' }, { id: 'asc' }],
      }),
    ]);
    const foreignAmountOf = (amount: Prisma.Decimal | null) => amount?.toFixed(2) ?? null;
    const figures = cashExpectation(
      payments.map((payment) => ({
        amountVnd: payment.amountVnd,
        method: payment.method,
        foreignCurrency: payment.foreignCurrency,
        foreignAmount: foreignAmountOf(payment.foreignAmount),
      })),
      deposits,
    );
    return {
      user,
      from: from?.toISOString() ?? null,
      until: until.toISOString(),
      figures,
      payments: payments.map((payment) => ({
        id: payment.id,
        receivedAt: payment.receivedAt.toISOString(),
        category: payment.category,
        amountVnd: payment.amountVnd,
        foreignCurrency: payment.foreignCurrency,
        foreignAmount: foreignAmountOf(payment.foreignAmount),
        contract: payment.contract,
      })),
      deposits: deposits.map((deposit) => ({
        id: deposit.id,
        at: deposit.at.toISOString(),
        kind: deposit.kind,
        amountVnd: deposit.amountVnd,
        contract: deposit.contract,
      })),
    };
  }
}

function figureColumns(figures: CashFigures) {
  return {
    cashPaymentsVnd: figures.cashPaymentsVnd,
    depositsReceivedVnd: figures.depositsReceivedVnd,
    depositsRefundedVnd: figures.depositsRefundedVnd,
    expectedVnd: figures.expectedVnd,
    foreignCash: figures.foreignCash as unknown as Prisma.InputJsonValue,
  };
}
