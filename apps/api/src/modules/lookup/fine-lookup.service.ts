import { Injectable } from '@nestjs/common';
import { contractSegments } from '@motorent/contracts/contracts';
import { plateKey } from '@motorent/contracts/fleet';
import type { FineLookupQuery, FineLookupResponse } from '@motorent/contracts/lookup';
import { Clock } from '../../common/clock/clock';
import { contractPhotoKinds, NO_PHOTOS } from '../../common/schedule/photo-kinds';
import { PrismaService } from '../../database/prisma.service';
import { CONTRACT_INCLUDE, toContract } from '../contracts/contracts.rules';

/**
 * Tra phạt nguội (ADM-LOOK01, spec §6.3.4): a fine names a plate and a moment. Every bike that
 * ever carried the plate is searched, retired ones too, for a rental out on it at that moment.
 */
@Injectable()
export class FineLookupService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: Clock,
  ) {}

  async lookup(query: FineLookupQuery): Promise<FineLookupResponse> {
    const vehicles = await this.prisma.vehicle.findMany({
      where: { plateKey: plateKey(query.plate) },
      select: { id: true, plate: true, isActive: true },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    });
    const ids = vehicles.map((vehicle) => vehicle.id);
    if (ids.length === 0) return { vehicles: [], matches: [] };
    const at = new Date(query.at);
    // Rentals that touched one of these bikes and started by then; segments decide the rest.
    const rows = await this.prisma.contract.findMany({
      where: {
        pickupAt: { lte: at },
        OR: [
          { vehicleId: { in: ids } },
          {
            swaps: { some: { OR: [{ fromVehicleId: { in: ids } }, { toVehicleId: { in: ids } }] } },
          },
        ],
      },
      include: CONTRACT_INCLUDE,
      orderBy: [{ pickupAt: 'asc' }, { id: 'asc' }],
    });
    const now = this.clock.now();
    const time = at.getTime();
    const plates = new Map(vehicles.map((vehicle) => [vehicle.id, vehicle.plate]));
    const found = rows.flatMap((row) => {
      const segments = contractSegments(
        {
          pickupAt: row.pickupAt.toISOString(),
          returnAt: row.returnAt.toISOString(),
          returnedAt: row.return?.returnedAt.toISOString() ?? null,
          vehicleId: row.vehicleId,
          swaps: row.swaps.map((swap) => ({
            swappedAt: swap.swappedAt.toISOString(),
            fromVehicleId: swap.fromVehicleId,
            toVehicleId: swap.toVehicleId,
          })),
        },
        now,
      );
      const segment = segments.find(
        (candidate) =>
          plates.has(candidate.vehicleId) &&
          Date.parse(candidate.from) <= time &&
          time < Date.parse(candidate.until),
      );
      return segment === undefined ? [] : [{ row, vehicleId: segment.vehicleId }];
    });
    const kinds = await contractPhotoKinds(
      this.prisma,
      found.map((match) => match.row),
    );
    return {
      vehicles,
      matches: found.map(({ row, vehicleId }) => ({
        contract: toContract(row, kinds.get(row.id) ?? NO_PHOTOS, now),
        vehicle: { id: vehicleId, plate: plates.get(vehicleId) ?? '' },
      })),
    };
  }
}
