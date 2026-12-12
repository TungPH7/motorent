import { Injectable } from '@nestjs/common';
import { addCalendarDays, shopDateOf, shopDayStart } from '@motorent/contracts/shop-time';
import type { TodayResponse } from '@motorent/contracts/today';
import type { Role } from '@motorent/contracts/roles';
import { Clock } from '../../common/clock/clock';
import { contractPhotoKinds, NO_PHOTOS } from '../../common/schedule/photo-kinds';
import { PrismaService } from '../../database/prisma.service';
import { CONTRACT_INCLUDE, toContract } from '../contracts/contracts.rules';
import { HOLD_INCLUDE, toHold } from '../holds/schedule.rules';

/** "Hôm nay" (ADM-HOME01): what goes out and comes back up to the end of tomorrow. */
@Injectable()
export class TodayService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: Clock,
  ) {}

  async today(role: Role): Promise<TodayResponse> {
    const now = this.clock.now();
    const date = shopDateOf(now);
    const end = shopDayStart(addCalendarDays(date, 2));
    const [holds, contracts, rentals] = await Promise.all([
      this.prisma.hold.findMany({
        where: { status: 'HELD', pickupAt: { lt: end } },
        include: HOLD_INCLUDE,
        orderBy: [{ pickupAt: 'asc' }, { id: 'asc' }],
      }),
      this.prisma.contract.findMany({
        where: { status: 'ACTIVE', returnAt: { lt: end } },
        include: CONTRACT_INCLUDE,
        orderBy: [{ returnAt: 'asc' }, { id: 'asc' }],
      }),
      role === 'OWNER' ? this.rentals() : Promise.resolve(null),
    ]);
    const kinds = await contractPhotoKinds(this.prisma, contracts);
    return {
      date,
      pickups: holds.map((row) => toHold(row, now)),
      returns: contracts.map((row) => toContract(row, kinds.get(row.id) ?? NO_PHOTOS, now)),
      rentals,
    };
  }

  /** The owner's view of the risk (§6.3.4): rentals under way, and those with a rider short of the licence. */
  private async rentals(): Promise<{ active: number; unlicensed: number }> {
    const [active, unlicensed] = await Promise.all([
      this.prisma.contract.count({ where: { status: 'ACTIVE' } }),
      this.prisma.contract.count({ where: { status: 'ACTIVE', unlicensedDriver: true } }),
    ]);
    return { active, unlicensed };
  }
}
