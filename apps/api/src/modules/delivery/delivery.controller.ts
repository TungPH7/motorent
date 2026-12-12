import { Body, Controller, Post } from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import {
  deliveryEstimateRequestSchema,
  type DeliveryEstimate,
  type DeliveryEstimateRequest,
} from '@motorent/contracts/delivery-estimate';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { AuthUser } from '../auth/types/jwt-payload';
import { Action } from '../authz/casl-ability.factory';
import { CheckPolicies } from '../authz/check-policies.decorator';
import { DeliveryService } from './delivery.service';

/** Estimates per minute per IP: plenty for staff, and a cap on what a stuck page could spend. */
export const DELIVERY_ESTIMATE_LIMIT = 10;
const ONE_MINUTE_MS = 60_000;

@ApiTags('Holds')
@ApiCookieAuth()
@Controller({ path: 'delivery', version: '1' })
export class DeliveryController {
  constructor(private readonly delivery: DeliveryService) {}

  @Post('estimate')
  @Throttle({ default: { limit: DELIVERY_ESTIMATE_LIMIT, ttl: ONE_MINUTE_MS } })
  @CheckPolicies((ability) => ability.can(Action.Create, 'DeliveryEstimate'))
  @ApiOperation({
    summary: 'Road distance from a location to an address; 503 DISTANCE_UNAVAILABLE without a key.',
  })
  estimate(
    @CurrentUser() actor: AuthUser,
    @Body(new ZodValidationPipe(deliveryEstimateRequestSchema)) body: DeliveryEstimateRequest,
  ): Promise<DeliveryEstimate> {
    return this.delivery.estimate(actor.userId, body);
  }
}
