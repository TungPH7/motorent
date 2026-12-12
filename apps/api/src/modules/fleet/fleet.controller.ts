import { Controller, Get } from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { FleetResponse } from '@motorent/contracts/fleet';
import { Action } from '../authz/casl-ability.factory';
import { CheckPolicies } from '../authz/check-policies.decorator';
import { VehiclesService } from './vehicles.service';

/** The Fleet screen (ADM-FLEET01): owner and staff. */
@ApiTags('Fleet')
@ApiCookieAuth()
@Controller({ path: 'fleet', version: '1' })
export class FleetController {
  constructor(private readonly vehicles: VehiclesService) {}

  @Get()
  @CheckPolicies(
    (ability) => ability.can(Action.Read, 'BikeModel') && ability.can(Action.Read, 'Vehicle'),
  )
  @ApiOperation({ summary: 'Every bike model and every vehicle, in use or not.' })
  fleet(): Promise<FleetResponse> {
    return this.vehicles.fleet();
  }
}
