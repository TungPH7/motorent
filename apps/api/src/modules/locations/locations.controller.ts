import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  createLocationRequestSchema,
  updateLocationRequestSchema,
  type CreateLocationRequest,
  type Location,
  type LocationListResponse,
  type UpdateLocationRequest,
} from '@motorent/contracts/locations';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { AuthUser } from '../auth/types/jwt-payload';
import { Action } from '../authz/casl-ability.factory';
import { CheckPolicies } from '../authz/check-policies.decorator';
import { LocationsService } from './locations.service';

/** Shop locations (ADM-SET03): everyone reads them, the owner edits them. */
@ApiTags('Locations')
@ApiCookieAuth()
@Controller({ path: 'locations', version: '1' })
export class LocationsController {
  constructor(private readonly locations: LocationsService) {}

  @Get()
  @CheckPolicies((ability) => ability.can(Action.Read, 'Location'))
  @ApiOperation({ summary: 'All locations, in use or not, oldest first.' })
  list(): Promise<LocationListResponse> {
    return this.locations.list();
  }

  @Post()
  @CheckPolicies((ability) => ability.can(Action.Create, 'Location'))
  @ApiOperation({ summary: 'Add a location.' })
  create(
    @CurrentUser() actor: AuthUser,
    @Body(new ZodValidationPipe(createLocationRequestSchema)) body: CreateLocationRequest,
  ): Promise<Location> {
    return this.locations.create(actor.userId, body);
  }

  @Patch(':id')
  @CheckPolicies((ability) => ability.can(Action.Update, 'Location'))
  @ApiOperation({ summary: 'Rename a location, or stop/resume using it.' })
  update(
    @CurrentUser() actor: AuthUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateLocationRequestSchema)) body: UpdateLocationRequest,
  ): Promise<Location> {
    return this.locations.update(actor.userId, id, body);
  }
}
