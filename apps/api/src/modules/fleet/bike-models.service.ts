import { Injectable } from '@nestjs/common';
import type {
  BikeModel,
  CreateBikeModelRequest,
  UpdateBikeModelRequest,
} from '@motorent/contracts/fleet';
import { inUse, isUniqueViolation, notFound } from '../../common/errors/http-errors';
import { PrismaService } from '../../database/prisma.service';
import { AuditService } from '../audit/audit.service';
import { lockForRetire } from '../../database/reference-locks';
import { slugTaken, toBikeModel } from './fleet.rules';

@Injectable()
export class BikeModelsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async create(actorId: string, input: CreateBikeModelRequest): Promise<BikeModel> {
    try {
      return await this.insert(actorId, input);
    } catch (error) {
      if (isUniqueViolation(error)) throw slugTaken();
      throw error;
    }
  }

  private insert(actorId: string, input: CreateBikeModelRequest): Promise<BikeModel> {
    return this.prisma.$transaction(async (tx) => {
      const model = toBikeModel(await tx.bikeModel.create({ data: input }));
      await this.audit.record(tx, {
        actorId,
        action: 'BIKE_MODEL_CREATED',
        entityType: 'BikeModel',
        entityId: model.id,
        before: null,
        after: model,
      });
      return model;
    });
  }

  /** Replaces the model; retiring it is refused while a vehicle in use belongs to it. */
  async update(actorId: string, id: string, input: UpdateBikeModelRequest): Promise<BikeModel> {
    try {
      return await this.replace(actorId, id, input);
    } catch (error) {
      if (isUniqueViolation(error)) throw slugTaken();
      throw error;
    }
  }

  private replace(actorId: string, id: string, input: UpdateBikeModelRequest): Promise<BikeModel> {
    return this.prisma.$transaction(async (tx) => {
      if (!(await lockForRetire(tx, 'bike_models', id))) throw notFound('No such bike model.');
      const current = await tx.bikeModel.findUniqueOrThrow({ where: { id } });
      if (current.isActive && !input.isActive) {
        const vehicles = await tx.vehicle.count({ where: { bikeModelId: id, isActive: true } });
        if (vehicles > 0) throw inUse('Vehicles in use belong to this bike model.');
      }
      const model = toBikeModel(await tx.bikeModel.update({ where: { id }, data: input }));
      await this.audit.record(tx, {
        actorId,
        action: 'BIKE_MODEL_UPDATED',
        entityType: 'BikeModel',
        entityId: id,
        before: toBikeModel(current),
        after: model,
      });
      return model;
    });
  }
}
