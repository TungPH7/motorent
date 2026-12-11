import { Injectable } from '@nestjs/common';
import type {
  CreateLocationRequest,
  Location,
  LocationListResponse,
  UpdateLocationRequest,
} from '@motorent/contracts/locations';
import { notFound } from '../../common/errors/http-errors';
import { PrismaService } from '../../database/prisma.service';
import type { Location as LocationRow } from '../../generated/prisma/client';
import { AuditService } from '../audit/audit.service';

export function toLocation(row: LocationRow): Location {
  return {
    id: row.id,
    name: row.name,
    address: row.address,
    isActive: row.isActive,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

@Injectable()
export class LocationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async list(): Promise<LocationListResponse> {
    const rows = await this.prisma.location.findMany({ orderBy: { createdAt: 'asc' } });
    return { data: rows.map(toLocation) };
  }

  create(actorId: string, input: CreateLocationRequest): Promise<Location> {
    return this.prisma.$transaction(async (tx) => {
      const location = toLocation(await tx.location.create({ data: input }));
      await this.audit.record(tx, {
        actorId,
        action: 'LOCATION_CREATED',
        entityType: 'Location',
        entityId: location.id,
        before: null,
        after: location,
      });
      return location;
    });
  }

  update(actorId: string, id: string, input: UpdateLocationRequest): Promise<Location> {
    return this.prisma.$transaction(async (tx) => {
      const current = await tx.location.findUnique({ where: { id } });
      if (!current) throw notFound('No such location.');
      const location = toLocation(await tx.location.update({ where: { id }, data: input }));
      await this.audit.record(tx, {
        actorId,
        action: 'LOCATION_UPDATED',
        entityType: 'Location',
        entityId: id,
        before: toLocation(current),
        after: location,
      });
      return location;
    });
  }
}
