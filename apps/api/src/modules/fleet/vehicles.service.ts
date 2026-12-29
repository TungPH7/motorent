import { Injectable } from '@nestjs/common';
import {
  plateKey,
  type CreateVehicleRequest,
  type FleetResponse,
  type TechnicalStatus,
  type UpdateVehicleRequest,
  type Vehicle,
} from '@motorent/contracts/fleet';
import { isUniqueViolation, notFound } from '../../common/errors/http-errors';
import { fromCalendarDate } from '../../common/lib/calendar-date';
import { PrismaService } from '../../database/prisma.service';
import { AuditService } from '../audit/audit.service';
import { shareReferences } from '../../database/reference-locks';
import {
  assertActiveReferences,
  assertReferencesExist,
  plateTaken,
  toBikeModel,
  toVehicle,
} from './fleet.rules';

/** The columns the owner's vehicle form writes; the technical status is left to its switch. */
function toData(input: Omit<CreateVehicleRequest, 'technicalStatus'>) {
  return {
    plate: input.plate,
    plateKey: plateKey(input.plate),
    bikeModelId: input.bikeModelId,
    locationId: input.locationId,
    color: input.color,
    modelYear: input.modelYear,
    purchasedOn: fromCalendarDate(input.purchasedOn),
    purchaseCondition: input.purchaseCondition,
    warrantyUntil: input.warrantyUntil === null ? null : fromCalendarDate(input.warrantyUntil),
    odometerKm: input.odometerKm,
  };
}

@Injectable()
export class VehiclesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  /** Every model and every vehicle, oldest first: the Fleet screen shows them together. */
  async fleet(): Promise<FleetResponse> {
    const [models, vehicles] = await Promise.all([
      this.prisma.bikeModel.findMany({ orderBy: { createdAt: 'asc' } }),
      this.prisma.vehicle.findMany({ orderBy: { createdAt: 'asc' } }),
    ]);
    return { bikeModels: models.map(toBikeModel), vehicles: vehicles.map(toVehicle) };
  }

  async create(actorId: string, input: CreateVehicleRequest): Promise<Vehicle> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const refs = await shareReferences(tx, input.bikeModelId, input.locationId);
        assertActiveReferences(refs.model, refs.location);
        const vehicle = toVehicle(
          await tx.vehicle.create({
            data: {
              ...toData(input),
              // In use from the start: the plate is taken among bikes in use.
              activePlateKey: plateKey(input.plate),
              technicalStatus: input.technicalStatus,
            },
          }),
        );
        await this.audit.record(tx, {
          actorId,
          action: 'VEHICLE_CREATED',
          entityType: 'Vehicle',
          entityId: vehicle.id,
          before: null,
          after: vehicle,
        });
        return vehicle;
      });
    } catch (error) {
      if (isUniqueViolation(error)) throw plateTaken();
      throw error;
    }
  }

  /**
   * Replaces the vehicle. A vehicle in use must sit on a model and a location in use; a retired one
   * stays editable even when its model or location has been retired since.
   */
  async update(actorId: string, id: string, input: UpdateVehicleRequest): Promise<Vehicle> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const current = await tx.vehicle.findUnique({ where: { id } });
        if (!current) throw notFound('No such vehicle.');
        const moved =
          input.bikeModelId !== current.bikeModelId || input.locationId !== current.locationId;
        if (moved || (input.isActive && !current.isActive)) {
          const refs = await shareReferences(tx, input.bikeModelId, input.locationId);
          if (input.isActive) assertActiveReferences(refs.model, refs.location);
          else assertReferencesExist(refs.model, refs.location);
        }
        const vehicle = toVehicle(
          await tx.vehicle.update({
            where: { id },
            data: {
              ...toData(input),
              isActive: input.isActive,
              // A retired bike keeps its plate for fine lookups, but frees it for another bike.
              activePlateKey: input.isActive ? plateKey(input.plate) : null,
            },
          }),
        );
        await this.audit.record(tx, {
          actorId,
          action: 'VEHICLE_UPDATED',
          entityType: 'Vehicle',
          entityId: id,
          before: toVehicle(current),
          after: vehicle,
        });
        return vehicle;
      });
    } catch (error) {
      if (isUniqueViolation(error)) throw plateTaken();
      throw error;
    }
  }

  /** In maintenance or not: the one change staff may make (spec §6.3.4). */
  setTechnicalStatus(actorId: string, id: string, status: TechnicalStatus): Promise<Vehicle> {
    return this.prisma.$transaction(async (tx) => {
      const current = await tx.vehicle.findUnique({ where: { id } });
      if (!current) throw notFound('No such vehicle.');
      if (current.technicalStatus === status) return toVehicle(current);
      const vehicle = toVehicle(
        await tx.vehicle.update({ where: { id }, data: { technicalStatus: status } }),
      );
      await this.audit.record(tx, {
        actorId,
        action: 'VEHICLE_STATUS_CHANGED',
        entityType: 'Vehicle',
        entityId: id,
        before: toVehicle(current),
        after: vehicle,
      });
      return vehicle;
    });
  }
}
