import {
  Injectable,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import type {
  DeliveryEstimate,
  DeliveryEstimateRequest,
} from '@motorent/contracts/delivery-estimate';
import { ERROR_CODES } from '@motorent/contracts/errors';
import { notFound } from '../../common/errors/http-errors';
import { PrismaService } from '../../database/prisma.service';
import {
  AddressNotFoundError,
  DistanceService,
  DistanceUnavailableError,
} from './distance.service';

@Injectable()
export class DeliveryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly distance: DistanceService,
  ) {}

  /** Measures the road from the location to the address and keeps the answer for a hold to cite. */
  async estimate(actorId: string, input: DeliveryEstimateRequest): Promise<DeliveryEstimate> {
    const location = await this.prisma.location.findUnique({ where: { id: input.locationId } });
    if (!location) throw notFound('No such location.');
    if (!location.isActive) {
      throw new UnprocessableEntityException({
        code: ERROR_CODES.REFERENCE_INACTIVE,
        message: 'The location is no longer in use.',
        errors: [{ field: 'locationId', message: ERROR_CODES.REFERENCE_INACTIVE }],
      });
    }
    const distanceMeters = await this.measure(location.address, input.address);
    const row = await this.prisma.deliveryEstimate.create({
      data: {
        locationId: location.id,
        address: input.address,
        distanceMeters,
        createdById: actorId,
      },
    });
    return {
      id: row.id,
      locationId: row.locationId,
      address: row.address,
      distanceMeters: row.distanceMeters,
      createdAt: row.createdAt.toISOString(),
    };
  }

  private async measure(origin: string, destination: string): Promise<number> {
    try {
      return await this.distance.roadDistanceMeters(origin, destination);
    } catch (error) {
      if (error instanceof AddressNotFoundError) {
        throw new UnprocessableEntityException({
          code: ERROR_CODES.ADDRESS_NOT_FOUND,
          message: error.message,
          errors: [{ field: 'address', message: ERROR_CODES.ADDRESS_NOT_FOUND }],
        });
      }
      if (error instanceof DistanceUnavailableError) {
        throw new ServiceUnavailableException({
          code: ERROR_CODES.DISTANCE_UNAVAILABLE,
          message: error.message,
        });
      }
      throw error;
    }
  }
}
