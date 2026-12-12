import { Body, Controller, Param, Post, Put } from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  createDriverRequestSchema,
  updateDriverRequestSchema,
  type CreateDriverRequest,
  type Driver,
  type UpdateDriverRequest,
} from '@motorent/contracts/customers';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { AuthUser } from '../auth/types/jwt-payload';
import { Action } from '../authz/casl-ability.factory';
import { CheckPolicies } from '../authz/check-policies.decorator';
import { DriversService } from './drivers.service';

/** The drivers of a customer: whoever rides the bike, with or without a licence. */
@ApiTags('Customers')
@ApiCookieAuth()
@Controller({ version: '1' })
export class DriversController {
  constructor(private readonly drivers: DriversService) {}

  @Post('customers/:customerId/drivers')
  @CheckPolicies((ability) => ability.can(Action.Create, 'Driver'))
  @ApiOperation({ summary: 'Add a driver to a customer.' })
  create(
    @CurrentUser() actor: AuthUser,
    @Param('customerId') customerId: string,
    @Body(new ZodValidationPipe(createDriverRequestSchema)) body: CreateDriverRequest,
  ): Promise<Driver> {
    return this.drivers.create(actor.userId, customerId, body);
  }

  @Put('drivers/:id')
  @CheckPolicies((ability) => ability.can(Action.Update, 'Driver'))
  @ApiOperation({ summary: 'Replace a driver.' })
  update(
    @CurrentUser() actor: AuthUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateDriverRequestSchema)) body: UpdateDriverRequest,
  ): Promise<Driver> {
    return this.drivers.update(actor.userId, id, body);
  }
}
