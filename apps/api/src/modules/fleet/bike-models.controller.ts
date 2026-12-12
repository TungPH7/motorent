import { Body, Controller, Param, Patch, Post } from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  createBikeModelRequestSchema,
  updateBikeModelRequestSchema,
  type BikeModel,
  type CreateBikeModelRequest,
  type UpdateBikeModelRequest,
} from '@motorent/contracts/fleet';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { AuthUser } from '../auth/types/jwt-payload';
import { Action } from '../authz/casl-ability.factory';
import { CheckPolicies } from '../authz/check-policies.decorator';
import { BikeModelsService } from './bike-models.service';

/** Bike models with their prices and deposit (ADM-FLEET02): owner only. */
@ApiTags('Fleet')
@ApiCookieAuth()
@Controller({ path: 'bike-models', version: '1' })
export class BikeModelsController {
  constructor(private readonly models: BikeModelsService) {}

  @Post()
  @CheckPolicies((ability) => ability.can(Action.Create, 'BikeModel'))
  @ApiOperation({ summary: 'Add a bike model.' })
  create(
    @CurrentUser() actor: AuthUser,
    @Body(new ZodValidationPipe(createBikeModelRequestSchema)) body: CreateBikeModelRequest,
  ): Promise<BikeModel> {
    return this.models.create(actor.userId, body);
  }

  @Patch(':id')
  @CheckPolicies((ability) => ability.can(Action.Update, 'BikeModel'))
  @ApiOperation({ summary: 'Replace a bike model, or stop/resume using it.' })
  update(
    @CurrentUser() actor: AuthUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateBikeModelRequestSchema)) body: UpdateBikeModelRequest,
  ): Promise<BikeModel> {
    return this.models.update(actor.userId, id, body);
  }
}
