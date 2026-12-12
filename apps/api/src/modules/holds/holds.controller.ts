import { Body, Controller, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  cancelHoldRequestSchema,
  createHoldRequestSchema,
  holdCheckRequestSchema,
  holdListQuerySchema,
  updateHoldRequestSchema,
  type CancelHoldRequest,
  type CreateHoldRequest,
  type Hold,
  type ParsedHoldCheckRequest,
  type HoldCheckResponse,
  type HoldListQuery,
  type HoldListResponse,
  type UpdateHoldRequest,
} from '@motorent/contracts/holds';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { AuthUser } from '../auth/types/jwt-payload';
import { Action } from '../authz/casl-ability.factory';
import { CheckPolicies } from '../authz/check-policies.decorator';
import { HoldsService } from './holds.service';

/** Holds (ADM-HOLD01–02): staff keep a bike for a guest, warned of clashes, never blocked by them. */
@ApiTags('Holds')
@ApiCookieAuth()
@Controller({ path: 'holds', version: '1' })
export class HoldsController {
  constructor(private readonly holds: HoldsService) {}

  @Get()
  @CheckPolicies((ability) => ability.can(Action.Read, 'Hold'))
  @ApiOperation({ summary: 'Holds of one status (held by default), optionally of one customer.' })
  list(
    @Query(new ZodValidationPipe(holdListQuerySchema)) query: HoldListQuery,
  ): Promise<HoldListResponse> {
    return this.holds.list(query);
  }

  @Post('check')
  @HttpCode(200)
  @CheckPolicies((ability) => ability.can(Action.Read, 'Hold'))
  @ApiOperation({
    summary:
      'What would clash with holding this bike over this time; the hold or contract named never clashes with itself.',
  })
  check(
    @Body(new ZodValidationPipe(holdCheckRequestSchema)) body: ParsedHoldCheckRequest,
  ): Promise<HoldCheckResponse> {
    return this.holds.check(body);
  }

  @Get(':id')
  @CheckPolicies((ability) => ability.can(Action.Read, 'Hold'))
  @ApiOperation({ summary: 'One hold.' })
  get(@Param('id') id: string): Promise<Hold> {
    return this.holds.get(id);
  }

  @Post()
  @CheckPolicies((ability) => ability.can(Action.Create, 'Hold'))
  @ApiOperation({ summary: 'Hold a bike; 409 SCHEDULE_CONFLICT unless a clash was confirmed.' })
  create(
    @CurrentUser() actor: AuthUser,
    @Body(new ZodValidationPipe(createHoldRequestSchema)) body: CreateHoldRequest,
  ): Promise<Hold> {
    return this.holds.create(actor.userId, body);
  }

  @Patch(':id')
  @CheckPolicies((ability) => ability.can(Action.Update, 'Hold'))
  @ApiOperation({ summary: 'Replace a hold that is still held.' })
  update(
    @CurrentUser() actor: AuthUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateHoldRequestSchema)) body: UpdateHoldRequest,
  ): Promise<Hold> {
    return this.holds.update(actor.userId, id, body);
  }

  @Post(':id/cancel')
  @HttpCode(200)
  @CheckPolicies((ability) => ability.can(Action.Update, 'Hold'))
  @ApiOperation({ summary: 'Cancel a hold that is still held, with an optional reason.' })
  cancel(
    @CurrentUser() actor: AuthUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(cancelHoldRequestSchema)) body: CancelHoldRequest,
  ): Promise<Hold> {
    return this.holds.cancel(actor.userId, id, body);
  }
}
