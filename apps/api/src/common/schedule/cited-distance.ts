import { BadRequestException } from '@nestjs/common';
import { ERROR_CODES } from '@motorent/contracts/errors';
import type { HoldDeliveryInput } from '@motorent/contracts/holds';
import type { Prisma } from '../../generated/prisma/client';

/**
 * The service distance of the estimate a delivery cites. The estimate must be for this address and
 * measured from the location of the bike; the client's own number is never taken as the service's.
 */
export async function citedDistance(
  tx: Prisma.TransactionClient,
  delivery: HoldDeliveryInput | null,
  locationId: string,
): Promise<number | null> {
  if (delivery === null || delivery.estimateId === null) return null;
  const estimate = await tx.deliveryEstimate.findUnique({ where: { id: delivery.estimateId } });
  if (!estimate || estimate.locationId !== locationId || estimate.address !== delivery.address) {
    throw new BadRequestException({
      code: ERROR_CODES.VALIDATION_FAILED,
      errors: [{ field: 'delivery.estimateId', message: 'estimateMismatch' }],
    });
  }
  return estimate.distanceMeters;
}
