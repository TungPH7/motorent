import { Body, Controller, Param, Patch, Post } from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  createVehicleRequestSchema,
  updateVehicleRequestSchema,
  vehicleTechnicalStatusRequestSchema,
  type CreateVehicleRequest,
  type UpdateVehicleRequest,
  type Vehicle,
  type VehicleTechnicalStatusRequest,
} from '@motorent/contracts/fleet';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { AuthUser } from '../auth/types/jwt-payload';
import { Action } from '../authz/casl-ability.factory';
import { CheckPolicies } from '../authz/check-policies.decorator';
import { VehiclesService } from './vehicles.service';

/** Vehicles (ADM-FLEET03): the owner edits them; staff flag maintenance. */
@ApiTags('Fleet')
@ApiCookieAuth()
@Controller({ path: 'vehicles', version: '1' })
export class VehiclesController {
  constructor(private readonly vehicles: VehiclesService) {}

  @Post()
  @CheckPolicies((ability) => ability.can(Action.Create, 'Vehicle'))
  @ApiOperation({ summary: 'Add a vehicle.' })
  create(
    @CurrentUser() actor: AuthUser,
    @Body(new ZodValidationPipe(createVehicleRequestSchema)) body: CreateVehicleRequest,
  ): Promise<Vehicle> {
    return this.vehicles.create(actor.userId, body);
  }

  @Patch(':id')
  @CheckPolicies((ability) => ability.can(Action.Update, 'Vehicle'))
  @ApiOperation({ summary: 'Replace a vehicle, or retire it.' })
  update(
    @CurrentUser() actor: AuthUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateVehicleRequestSchema)) body: UpdateVehicleRequest,
  ): Promise<Vehicle> {
    return this.vehicles.update(actor.userId, id, body);
  }

  @Patch(':id/technical-status')
  @CheckPolicies((ability) => ability.can(Action.Update, 'VehicleTechnicalStatus'))
  @ApiOperation({ summary: 'Mark a vehicle in maintenance, or available again.' })
  setTechnicalStatus(
    @CurrentUser() actor: AuthUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(vehicleTechnicalStatusRequestSchema))
    body: VehicleTechnicalStatusRequest,
  ): Promise<Vehicle> {
    return this.vehicles.setTechnicalStatus(actor.userId, id, body.technicalStatus);
  }
}
