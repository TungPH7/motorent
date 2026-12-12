import { Injectable } from '@nestjs/common';
import { contractSegments } from '@motorent/contracts/contracts';
import {
  summarizeRevenue,
  vehicleAt,
  type AdjustmentList,
  type AdjustmentRow,
  type RevenuePaymentList,
  type RevenueQuery,
  type RevenueRangeQuery,
  type RevenueResponse,
} from '@motorent/contracts/revenue';
import {
  addCalendarDays,
  periodBuckets,
  periodRange,
  shopDayStart,
} from '@motorent/contracts/shop-time';
import { Clock } from '../../common/clock/clock';
import { PrismaService } from '../../database/prisma.service';
import type { Prisma } from '../../generated/prisma/client';

const PERSON = { select: { id: true, displayName: true } } as const;
const CONTRACT_FOR_REVENUE = {
  select: {
    id: true,
    paperNumber: true,
    pickupAt: true,
    returnAt: true,
    vehicleId: true,
    customer: { select: { id: true, fullName: true } },
    return: { select: { returnedAt: true } },
    swaps: { select: { swappedAt: true, fromVehicleId: true, toVehicleId: true } },
  },
} as const;
type RevenueContract = Prisma.ContractGetPayload<typeof CONTRACT_FOR_REVENUE>;

interface TimeWindow {
  gte?: Date;
  lt?: Date;
}

/** Shop days `from` to `to`, both included, as instants. */
function windowOf(from: string, to: string): TimeWindow {
  return { gte: shopDayStart(from), lt: shopDayStart(addCalendarDays(to, 1)) };
}

/**
 * Doanh thu (ADM-REV01, owner): payments by when they were taken (§6.3.2), by bike and by who
 * took them, and the lists behind the CSV export.
 */
@Injectable()
export class RevenueService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: Clock,
  ) {}

  async summary(query: RevenueQuery): Promise<RevenueResponse> {
    const period = query.granularity === 'YEAR' ? null : (query.period ?? '');
    let window: TimeWindow = {};
    let buckets: string[] = [];
    if (query.granularity !== 'YEAR' && period !== null) {
      const range = periodRange(query.granularity, period);
      window = { gte: shopDayStart(range.from), lt: shopDayStart(range.to) };
      buckets = periodBuckets(query.granularity, period);
    }
    const [payments, deposits] = await Promise.all([
      this.prisma.payment.findMany({
        where: { receivedAt: window },
        include: { contract: CONTRACT_FOR_REVENUE },
      }),
      this.prisma.depositMovement.groupBy({
        by: ['kind'],
        where: { at: window },
        _sum: { amountVnd: true },
      }),
    ]);
    const now = this.clock.now();
    const totals = summarizeRevenue(
      payments.map((payment) => ({
        amountVnd: payment.amountVnd,
        category: payment.category,
        method: payment.method,
        receivedAt: payment.receivedAt,
        receivedById: payment.receivedById,
        vehicleId: this.vehicleOf(payment.contract, payment.receivedAt, now),
      })),
      query.granularity,
      buckets,
    );
    const [vehicles, users] = await Promise.all([
      this.prisma.vehicle.findMany({
        where: { id: { in: totals.byVehicle.map((entry) => entry.vehicleId) } },
        select: { id: true, plate: true },
      }),
      this.prisma.user.findMany({
        where: { id: { in: totals.byStaff.map((entry) => entry.userId) } },
        select: { id: true, displayName: true },
      }),
    ]);
    const plates = new Map(vehicles.map((vehicle) => [vehicle.id, vehicle.plate]));
    const names = new Map(users.map((user) => [user.id, user.displayName]));
    const depositOf = (kind: 'RECEIVED' | 'DEDUCTED' | 'REFUNDED') =>
      deposits.find((row) => row.kind === kind)?._sum.amountVnd ?? 0;
    return {
      granularity: query.granularity,
      period,
      totalVnd: totals.totalVnd,
      deposits: {
        receivedVnd: depositOf('RECEIVED'),
        deductedVnd: depositOf('DEDUCTED'),
        refundedVnd: depositOf('REFUNDED'),
      },
      buckets: totals.buckets,
      byVehicle: totals.byVehicle.map((entry) => ({
        vehicle: { id: entry.vehicleId, plate: plates.get(entry.vehicleId) ?? '' },
        totalVnd: entry.totalVnd,
      })),
      byStaff: totals.byStaff.map((entry) => ({
        user: { id: entry.userId, displayName: names.get(entry.userId) ?? '' },
        totalVnd: entry.totalVnd,
      })),
    };
  }

  /** Every payment of the range, oldest first, with the bike the guest had then. */
  async payments(query: RevenueRangeQuery): Promise<RevenuePaymentList> {
    const rows = await this.prisma.payment.findMany({
      where: {
        receivedAt: windowOf(query.from, query.to),
        ...(query.userId === undefined ? {} : { receivedById: query.userId }),
      },
      include: { contract: CONTRACT_FOR_REVENUE, receivedBy: PERSON },
      orderBy: [{ receivedAt: 'asc' }, { id: 'asc' }],
    });
    const now = this.clock.now();
    const vehicleIds = [
      ...new Set(rows.map((row) => this.vehicleOf(row.contract, row.receivedAt, now))),
    ];
    const vehicles = await this.prisma.vehicle.findMany({
      where: { id: { in: vehicleIds } },
      select: { id: true, plate: true },
    });
    const plates = new Map(vehicles.map((vehicle) => [vehicle.id, vehicle.plate]));
    return {
      data: rows.map((row) => {
        const vehicleId = this.vehicleOf(row.contract, row.receivedAt, now);
        return {
          id: row.id,
          receivedAt: row.receivedAt.toISOString(),
          category: row.category,
          method: row.method,
          amountVnd: row.amountVnd,
          foreignCurrency: row.foreignCurrency,
          foreignAmount: row.foreignAmount?.toFixed(2) ?? null,
          note: row.note,
          receivedBy: row.receivedBy,
          contract: { id: row.contract.id, paperNumber: row.contract.paperNumber },
          customer: row.contract.customer,
          vehicle: { id: vehicleId, plate: plates.get(vehicleId) ?? '' },
        };
      }),
    };
  }

  /** Discounts and surcharges, and money given back (§6.3.4), oldest first. */
  async adjustments(query: RevenueRangeQuery): Promise<AdjustmentList> {
    const window = windowOf(query.from, query.to);
    const contract = {
      select: {
        id: true,
        paperNumber: true,
        customer: { select: { id: true, fullName: true } },
      },
    } as const;
    const [lines, givenBack] = await Promise.all([
      this.prisma.priceAdjustment.findMany({
        where: {
          createdAt: window,
          ...(query.userId === undefined ? {} : { createdById: query.userId }),
        },
        include: { contract, createdBy: PERSON },
      }),
      this.prisma.payment.findMany({
        where: {
          receivedAt: window,
          amountVnd: { lt: 0 },
          ...(query.userId === undefined ? {} : { receivedById: query.userId }),
        },
        include: { contract, receivedBy: PERSON },
      }),
    ]);
    const rows: AdjustmentRow[] = [
      ...lines.map((line) => ({
        id: line.id,
        kind: line.kind,
        line: line.line,
        amountVnd: line.amountVnd,
        reason: line.reason,
        at: line.createdAt.toISOString(),
        by: line.createdBy,
        contract: { id: line.contract.id, paperNumber: line.contract.paperNumber },
        customer: line.contract.customer,
      })),
      ...givenBack.map((payment) => ({
        id: payment.id,
        kind: 'GIVE_BACK' as const,
        line: payment.category,
        amountVnd: -payment.amountVnd,
        reason: payment.note,
        at: payment.receivedAt.toISOString(),
        by: payment.receivedBy,
        contract: { id: payment.contract.id, paperNumber: payment.contract.paperNumber },
        customer: payment.contract.customer,
      })),
    ];
    return {
      data: rows.sort((a, b) => a.at.localeCompare(b.at) || a.id.localeCompare(b.id)),
    };
  }

  /** The bike the guest had when the money was taken. */
  private vehicleOf(contract: RevenueContract, at: Date, now: Date): string {
    const segments = contractSegments(
      {
        pickupAt: contract.pickupAt.toISOString(),
        returnAt: contract.returnAt.toISOString(),
        returnedAt: contract.return?.returnedAt.toISOString() ?? null,
        vehicleId: contract.vehicleId,
        swaps: contract.swaps.map((swap) => ({
          swappedAt: swap.swappedAt.toISOString(),
          fromVehicleId: swap.fromVehicleId,
          toVehicleId: swap.toVehicleId,
        })),
      },
      now,
    );
    return vehicleAt(segments, at);
  }
}
